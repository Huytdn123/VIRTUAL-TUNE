package com.virtualtune.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Scheduled job removing accounts that remain unverified for more than 7 days (AUTH-06).
 */
@Component
public class UnverifiedAccountCleanupJob {

    private final EmailVerificationService emailVerificationService;

    public UnverifiedAccountCleanupJob(EmailVerificationService emailVerificationService) {
        this.emailVerificationService = emailVerificationService;
    }

    @Scheduled(cron = "0 0 3 * * *")
    public void runDailyCleanup() {
        emailVerificationService.purgeExpiredUnverifiedAccounts();
    }
}
