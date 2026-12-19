package com.virtualtune.service;

public interface EmailNotificationService {
    void sendEmailVerification(String recipientEmail, String recipientName, String garageName,
                               String verifyLink, int expiryHours);

    void sendPasswordResetEmail(String recipientEmail, String recipientName, String resetLink, int expiryMinutes);

    void sendStaffInvitationEmail(String recipientEmail, String recipientName, String garageName,
                                  String inviterName, String roleLabel, String workGroupLabel,
                                  String inviteLink, int expiryDays);
}
