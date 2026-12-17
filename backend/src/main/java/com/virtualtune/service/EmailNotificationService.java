package com.virtualtune.service;

public interface EmailNotificationService {
    void sendPasswordResetEmail(String recipientEmail, String recipientName, String resetLink, int expiryMinutes);
}
