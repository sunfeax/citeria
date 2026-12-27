package com.sunfeax.citeria.service;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DataAccessException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.sunfeax.citeria.exception.RequestValidationException;
import com.sunfeax.citeria.repository.AppointmentRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
@RequiredArgsConstructor
class DemoAutoReplyJob {

    private final AppointmentRepository appointmentRepository;
    private final AppointmentService appointmentService;

    @Value("${app.demo.replyDelaySeconds:15}")
    private long replyDelaySeconds;

    @Scheduled(fixedDelayString = "${app.demo.replyCheckIntervalMs:5000}")
    void reply() {
        Instant cutoff = Instant.now().minus(Duration.ofSeconds(replyDelaySeconds));
        appointmentRepository.findRequestsForShowcaseSpecialists(cutoff).forEach(this::answerRequest);
        appointmentRepository.findUnpaidByShowcaseClients(cutoff).forEach(this::payFor);
    }

    private void answerRequest(UUID appointmentId) {
        try {
            appointmentService.acceptAutomatically(appointmentId);
        } catch (RequestValidationException | DataAccessException ex) {
            log.debug("Declining demo request {}: {}", appointmentId, ex.getMessage());
            appointmentService.rejectAutomatically(appointmentId);
        }
    }

    private void payFor(UUID appointmentId) {
        try {
            appointmentService.payAutomatically(appointmentId);
        } catch (RequestValidationException ex) {
            log.debug("Demo payment for {} skipped: {}", appointmentId, ex.getMessage());
        }
    }
}
