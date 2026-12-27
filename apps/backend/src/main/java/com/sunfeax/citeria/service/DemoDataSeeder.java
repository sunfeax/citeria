package com.sunfeax.citeria.service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.DayOfWeek;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.sunfeax.citeria.dto.slot.SlotResponseDto;
import com.sunfeax.citeria.entity.AppointmentEntity;
import com.sunfeax.citeria.entity.OfferingEntity;
import com.sunfeax.citeria.entity.UserEntity;
import com.sunfeax.citeria.entity.WorkingHoursEntity;
import com.sunfeax.citeria.enums.AccountKind;
import com.sunfeax.citeria.enums.AppointmentStatus;
import com.sunfeax.citeria.enums.UserType;
import com.sunfeax.citeria.repository.AppointmentRepository;
import com.sunfeax.citeria.repository.OfferingRepository;
import com.sunfeax.citeria.repository.UserRepository;
import com.sunfeax.citeria.repository.WorkingHoursRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
class DemoDataSeeder {

    private static final String SPECIALIST_ABOUT = """
        Career coach for people who are changing jobs or asking for a promotion.

        Sessions are practical: we agree on one goal, work on it together and finish with clear next steps.""";

    private static final List<Visit> CLIENT_VISITS = List.of(
        new Visit(AppointmentStatus.COMPLETED, -21, -8),
        new Visit(AppointmentStatus.CANCELLED, -10, -1),
        new Visit(AppointmentStatus.CONFIRMED, 2, 8),
        new Visit(AppointmentStatus.AWAITING_PAYMENT, 3, 10),
        new Visit(AppointmentStatus.PENDING, 5, 14)
    );

    private static final List<Visit> SPECIALIST_VISITS = List.of(
        new Visit(AppointmentStatus.COMPLETED, -21, -8),
        new Visit(AppointmentStatus.COMPLETED, -7, -1),
        new Visit(AppointmentStatus.CANCELLED, -10, -1),
        new Visit(AppointmentStatus.CONFIRMED, 1, 5),
        new Visit(AppointmentStatus.PENDING, 2, 7),
        new Visit(AppointmentStatus.PENDING, 4, 10),
        new Visit(AppointmentStatus.PENDING, 7, 14)
    );

    private final UserRepository userRepository;
    private final OfferingRepository offeringRepository;
    private final WorkingHoursRepository workingHoursRepository;
    private final AppointmentRepository appointmentRepository;
    private final SlotService slotService;

    @Value("${app.booking.zone:UTC}")
    private String bookingZone;

    @Value("${app.booking.paymentWindowHours:24}")
    private long paymentWindowHours;

    void seedClient(UserEntity client) {
        List<OfferingEntity> offerings = new ArrayList<>(
            offeringRepository.findBySpecialistKindAndSpecialistIsActiveTrueAndIsActiveTrue(AccountKind.SHOWCASE)
        );
        Collections.shuffle(offerings);

        List<AppointmentEntity> booked = new ArrayList<>();
        for (Visit visit : CLIENT_VISITS) {
            for (OfferingEntity offering : offerings) {
                if (!isWithSpecialist(booked, offering.getSpecialist().getId())
                    && book(booked, visit, client, offering)) {
                    break;
                }
            }
        }
    }

    void seedSpecialist(UserEntity specialist) {
        specialist.setAbout(SPECIALIST_ABOUT);

        for (DayOfWeek day : List.of(
            DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY
        )) {
            addWorkingHours(specialist, day);
        }

        List<OfferingEntity> offerings = List.of(
            addOffering(specialist, "Career strategy session", "Decide on the next role and the steps that lead to it.", 60, 60, true),
            addOffering(specialist, "Interview practice", "A mock interview followed by feedback on every answer.", 45, 45, true),
            addOffering(specialist, "CV review", "Concrete edits that make your experience easy to read.", 30, 30, true)
        );
        addOffering(specialist, "Career change workshop", "A longer session for people moving to a new field.", 120, 95, false);

        List<UserEntity> clients = new ArrayList<>(
            userRepository.findByKindAndTypeAndIsActiveTrue(AccountKind.SHOWCASE, UserType.CLIENT)
        );
        Collections.shuffle(clients);

        List<AppointmentEntity> booked = new ArrayList<>();
        for (int i = 0; i < SPECIALIST_VISITS.size() && !clients.isEmpty(); i++) {
            book(booked, SPECIALIST_VISITS.get(i), clients.get(i % clients.size()), offerings.get(i % offerings.size()));
        }
    }

    private boolean book(List<AppointmentEntity> booked, Visit visit, UserEntity client, OfferingEntity offering) {
        LocalDate today = LocalDate.now(ZoneId.of(bookingZone));
        List<SlotResponseDto> slots = slotService
            .findFreeSlots(offering, today.plusDays(visit.fromDay()), today.plusDays(visit.toDay()))
            .stream()
            .filter(slot -> booked.stream().noneMatch(other -> overlaps(other, slot)))
            .toList();
        if (slots.isEmpty()) {
            return false;
        }

        SlotResponseDto slot = slots.get(ThreadLocalRandom.current().nextInt(slots.size()));
        AppointmentEntity appointment = new AppointmentEntity();
        appointment.setClient(client);
        appointment.setSpecialist(offering.getSpecialist());
        appointment.setOffering(offering);
        appointment.setStartTime(slot.startTime());
        appointment.setEndTime(slot.endTime());
        appointment.setStatus(visit.status());
        appointment.setPriceAmount(offering.getPriceAmount());
        appointment.setCurrency(offering.getCurrency());
        if (visit.status() == AppointmentStatus.AWAITING_PAYMENT) {
            appointment.setPaymentDeadline(Instant.now().plus(Duration.ofHours(paymentWindowHours)));
        }
        booked.add(appointmentRepository.save(appointment));
        return true;
    }

    private void addWorkingHours(UserEntity specialist, DayOfWeek day) {
        WorkingHoursEntity hours = new WorkingHoursEntity();
        hours.setSpecialist(specialist);
        hours.setDayOfWeek(day);
        hours.setStartTime(LocalTime.of(9, 0));
        hours.setEndTime(LocalTime.of(17, 0));
        workingHoursRepository.save(hours);
    }

    private OfferingEntity addOffering(
        UserEntity specialist,
        String name,
        String description,
        int durationMinutes,
        int price,
        boolean active
    ) {
        OfferingEntity offering = new OfferingEntity();
        offering.setSpecialist(specialist);
        offering.setName(name);
        offering.setDescription(description);
        offering.setDurationMinutes(durationMinutes);
        offering.setPriceAmount(BigDecimal.valueOf(price));
        offering.setCurrency("EUR");
        offering.setActive(active);
        return offeringRepository.save(offering);
    }

    private boolean isWithSpecialist(List<AppointmentEntity> booked, UUID specialistId) {
        return booked.stream().anyMatch(appointment -> appointment.getSpecialist().getId().equals(specialistId));
    }

    private boolean overlaps(AppointmentEntity appointment, SlotResponseDto slot) {
        return appointment.getStartTime().isBefore(slot.endTime())
            && appointment.getEndTime().isAfter(slot.startTime());
    }

    private record Visit(AppointmentStatus status, int fromDay, int toDay) {}
}
