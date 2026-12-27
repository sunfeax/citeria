package com.sunfeax.citeria.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sunfeax.citeria.dto.appointment.AppointmentPostRequestDto;
import com.sunfeax.citeria.dto.appointment.AppointmentResponseDto;
import com.sunfeax.citeria.dto.common.PageResponseDto;
import com.sunfeax.citeria.entity.AppointmentEntity;
import com.sunfeax.citeria.entity.OfferingEntity;
import com.sunfeax.citeria.entity.UserEntity;
import com.sunfeax.citeria.enums.AppointmentStatus;
import com.sunfeax.citeria.exception.ForbiddenException;
import com.sunfeax.citeria.exception.RequestValidationException;
import com.sunfeax.citeria.exception.ResourceNotFoundException;
import com.sunfeax.citeria.mapper.AppointmentMapper;
import com.sunfeax.citeria.normalizer.AppointmentFieldNormalizer;
import com.sunfeax.citeria.repository.AppointmentRepository;
import com.sunfeax.citeria.repository.OfferingRepository;
import com.sunfeax.citeria.security.CurrentUserProvider;
import com.sunfeax.citeria.util.PageableUtil;
import com.sunfeax.citeria.validation.AppointmentValidator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final AppointmentMapper appointmentMapper;
    private final OfferingRepository offeringRepository;
    private final AppointmentFieldNormalizer appointmentFieldNormalizer;
    private final AppointmentValidator appointmentValidator;
    private final CurrentUserProvider currentUserProvider;

    @Value("${app.booking.paymentWindowHours:24}")
    private long paymentWindowHours;

    @Value("${app.booking.preAppointmentBufferHours:6}")
    private long preAppointmentBufferHours;

    private static final Set<String> SORTABLE = Set.of("startTime", "status", "createdAt");
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.ASC, "startTime");

    @Transactional(readOnly = true)
    public PageResponseDto<AppointmentResponseDto> list(
        AppointmentStatus status,
        Instant from,
        Instant to,
        UUID offeringId,
        Pageable pageable
    ) {
        UserEntity current = currentUserProvider.getCurrentUser();

        List<Specification<AppointmentEntity>> specs = new ArrayList<>();
        if (!currentUserProvider.isAdmin(current)) {
            UUID me = current.getId();
            specs.add((root, query, cb) -> cb.or(
                cb.equal(root.get("client").get("id"), me),
                cb.equal(root.get("specialist").get("id"), me)
            ));
        }
        if (status != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (from != null) {
            specs.add((root, query, cb) -> cb.greaterThanOrEqualTo(root.<Instant>get("startTime"), from));
        }
        if (to != null) {
            specs.add((root, query, cb) -> cb.lessThanOrEqualTo(root.<Instant>get("startTime"), to));
        }
        if (offeringId != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("offering").get("id"), offeringId));
        }

        Pageable sanitized = PageableUtil.sanitizeSort(pageable, SORTABLE, DEFAULT_SORT);
        Page<AppointmentResponseDto> page = appointmentRepository.findAll(Specification.allOf(specs), sanitized)
            .map(appointmentMapper::toResponseDto);

        return PageResponseDto.from(page);
    }

    @Transactional(readOnly = true)
    public AppointmentResponseDto getById(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        assertParticipantOrAdmin(appointment);
        return appointmentMapper.toResponseDto(appointment);
    }

    @Transactional
    public AppointmentResponseDto create(AppointmentPostRequestDto request) {
        AppointmentPostRequestDto normalizedRequest = appointmentFieldNormalizer.normalizePostRequest(request);

        UserEntity client = currentUserProvider.getCurrentUser();
        OfferingEntity offering = findOfferingOrThrow(normalizedRequest.offeringId());

        appointmentValidator.validateCreate(normalizedRequest, client, offering);

        AppointmentEntity entity = appointmentMapper.createEntity(normalizedRequest, client, offering);
        AppointmentEntity saved = appointmentRepository.save(entity);

        return appointmentMapper.toResponseDto(saved);
    }

    @Transactional
    public AppointmentResponseDto accept(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        assertSpecialistOrAdmin(appointment);
        return appointmentMapper.toResponseDto(acceptRequest(appointment));
    }

    @Transactional
    public void acceptAutomatically(UUID id) {
        acceptRequest(findAppointmentOrThrow(id));
    }

    @Transactional
    public void rejectAutomatically(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        if (appointment.getStatus() == AppointmentStatus.PENDING) {
            appointment.setStatus(AppointmentStatus.REJECTED);
        }
    }

    @Transactional
    public void payAutomatically(UUID id) {
        confirmPayment(findAppointmentOrThrow(id));
    }

    private AppointmentEntity acceptRequest(AppointmentEntity appointment) {
        requireStatus(appointment, AppointmentStatus.PENDING);

        Instant deadline = computePaymentDeadline(appointment.getStartTime(), Instant.now());
        if (!deadline.isAfter(Instant.now())) {
            throw transitionError("Too late to accept: the payment window would already be closed");
        }

        appointment.setStatus(AppointmentStatus.AWAITING_PAYMENT);
        appointment.setPaymentDeadline(deadline);
        AppointmentEntity saved = appointmentRepository.save(appointment);
        rejectCompetingPendingRequests(saved);
        return saved;
    }

    private void rejectCompetingPendingRequests(AppointmentEntity accepted) {
        List<AppointmentEntity> competing = appointmentRepository
            .findBySpecialistIdAndStatusAndEndTimeGreaterThanAndStartTimeLessThan(
                accepted.getSpecialist().getId(),
                AppointmentStatus.PENDING,
                accepted.getStartTime(),
                accepted.getEndTime()
            )
            .stream()
            .filter(competitor -> !competitor.getId().equals(accepted.getId()))
            .toList();
        if (competing.isEmpty()) {
            return;
        }

        competing.forEach(competitor -> competitor.setStatus(AppointmentStatus.REJECTED));
        appointmentRepository.saveAll(competing);
    }

    @Transactional
    public AppointmentResponseDto reject(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        assertSpecialistOrAdmin(appointment);
        requireStatus(appointment, AppointmentStatus.PENDING);

        appointment.setStatus(AppointmentStatus.REJECTED);

        return appointmentMapper.toResponseDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponseDto pay(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        assertClientOrAdmin(appointment);
        return appointmentMapper.toResponseDto(confirmPayment(appointment));
    }

    private AppointmentEntity confirmPayment(AppointmentEntity appointment) {
        requireStatus(appointment, AppointmentStatus.AWAITING_PAYMENT);

        Instant deadline = appointment.getPaymentDeadline();
        if (deadline != null && Instant.now().isAfter(deadline)) {
            appointment.setStatus(AppointmentStatus.EXPIRED);
            appointmentRepository.save(appointment);
            throw transitionError("Payment window has expired");
        }

        appointment.setStatus(AppointmentStatus.CONFIRMED);
        appointment.setPaymentDeadline(null);
        return appointmentRepository.save(appointment);
    }

    @Transactional
    public AppointmentResponseDto cancel(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        assertParticipantOrAdmin(appointment);
        requireStatus(
            appointment,
            AppointmentStatus.PENDING,
            AppointmentStatus.AWAITING_PAYMENT,
            AppointmentStatus.CONFIRMED
        );

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setPaymentDeadline(null);

        return appointmentMapper.toResponseDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponseDto complete(UUID id) {
        AppointmentEntity appointment = findAppointmentOrThrow(id);
        assertSpecialistOrAdmin(appointment);
        requireStatus(appointment, AppointmentStatus.CONFIRMED);

        appointment.setStatus(AppointmentStatus.COMPLETED);

        return appointmentMapper.toResponseDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponseDto deleteById(UUID id) {
        currentUserProvider.requireAdmin();
        AppointmentEntity appointment = findAppointmentOrThrow(id);

        AppointmentResponseDto deletedAppointment = appointmentMapper.toResponseDto(appointment);
        appointmentRepository.delete(appointment);

        return deletedAppointment;
    }

    @Scheduled(fixedDelayString = "${app.booking.paymentExpiryCheckIntervalMs:300000}")
    @Transactional
    public void releaseStaleAppointments() {
        Instant now = Instant.now();

        List<AppointmentEntity> stale = new ArrayList<>();
        stale.addAll(appointmentRepository.findByStatusAndPaymentDeadlineBefore(AppointmentStatus.AWAITING_PAYMENT, now));
        stale.addAll(appointmentRepository.findByStatusAndStartTimeBefore(AppointmentStatus.PENDING, now));
        if (stale.isEmpty()) {
            return;
        }

        stale.forEach(appointment -> {
            appointment.setStatus(AppointmentStatus.EXPIRED);
            appointment.setPaymentDeadline(null);
        });
        appointmentRepository.saveAll(stale);

        log.debug("Released {} stale appointments (unpaid windows + lapsed requests)", stale.size());
    }

    private Instant computePaymentDeadline(Instant appointmentStart, Instant acceptedAt) {
        Instant byWindow = acceptedAt.plus(Duration.ofHours(paymentWindowHours));
        Instant byBuffer = appointmentStart.minus(Duration.ofHours(preAppointmentBufferHours));
        return byWindow.isBefore(byBuffer) ? byWindow : byBuffer;
    }

    private void requireStatus(AppointmentEntity appointment, AppointmentStatus... allowed) {
        for (AppointmentStatus status : allowed) {
            if (appointment.getStatus() == status) {
                return;
            }
        }
        throw transitionError("Action not allowed for an appointment in status " + appointment.getStatus());
    }

    private RequestValidationException transitionError(String message) {
        return new RequestValidationException(Map.of("status", message));
    }

    private void assertParticipantOrAdmin(AppointmentEntity appointment) {
        UserEntity current = currentUserProvider.getCurrentUser();
        if (currentUserProvider.isAdmin(current)) {
            return;
        }

        UUID currentId = current.getId();
        boolean participant = currentId.equals(appointment.getClient().getId())
            || currentId.equals(appointment.getSpecialist().getId());

        if (!participant) {
            throw new ForbiddenException("You do not have permission to access this appointment");
        }
    }

    private void assertSpecialistOrAdmin(AppointmentEntity appointment) {
        UserEntity current = currentUserProvider.getCurrentUser();
        if (currentUserProvider.isAdmin(current)) {
            return;
        }
        if (!current.getId().equals(appointment.getSpecialist().getId())) {
            throw new ForbiddenException("Only the specialist can perform this action");
        }
    }

    private void assertClientOrAdmin(AppointmentEntity appointment) {
        UserEntity current = currentUserProvider.getCurrentUser();
        if (currentUserProvider.isAdmin(current)) {
            return;
        }
        if (!current.getId().equals(appointment.getClient().getId())) {
            throw new ForbiddenException("Only the client can perform this action");
        }
    }

    private AppointmentEntity findAppointmentOrThrow(UUID id) {
        return appointmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Appointment with id " + id + " not found"));
    }

    private OfferingEntity findOfferingOrThrow(UUID offeringId) {
        return offeringRepository.findById(offeringId)
            .orElseThrow(
                () -> new ResourceNotFoundException("Service with id " + offeringId + " not found")
            );
    }
}
