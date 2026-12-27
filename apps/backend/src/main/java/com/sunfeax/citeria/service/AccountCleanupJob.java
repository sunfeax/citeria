package com.sunfeax.citeria.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.sunfeax.citeria.repository.AppointmentRepository;
import com.sunfeax.citeria.repository.OfferingRepository;
import com.sunfeax.citeria.repository.UserRepository;
import com.sunfeax.citeria.repository.WorkingHoursRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
class AccountCleanupJob {

    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final OfferingRepository offeringRepository;
    private final WorkingHoursRepository workingHoursRepository;

    @Value("${app.demo.accountLifetimeHours:24}")
    private long accountLifetimeHours;

    @Scheduled(cron = "${app.demo.cleanupCron:-}")
    @Transactional
    public void deleteExpiredAccounts() {
        Instant cutoff = Instant.now().minus(Duration.ofHours(accountLifetimeHours));
        List<UUID> userIds = userRepository.findVisitorIdsCreatedBefore(cutoff);
        if (userIds.isEmpty()) {
            return;
        }

        appointmentRepository.deleteByParticipants(userIds);
        workingHoursRepository.deleteBySpecialists(userIds);
        offeringRepository.deleteBySpecialists(userIds);
        userRepository.deleteByIds(userIds);
        log.info("Deleted {} visitor accounts older than {} hours", userIds.size(), accountLifetimeHours);
    }
}
