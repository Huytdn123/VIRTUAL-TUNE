package com.virtualtune.service.impl;

import com.virtualtune.service.EmailNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationServiceImpl implements EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationServiceImpl.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailHost;
    private final String mailFrom;
    private final boolean isDevProfile;

    public EmailNotificationServiceImpl(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            Environment environment,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${spring.mail.username:no-reply@virtualtune.vn}") String mailFrom) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailHost = mailHost != null ? mailHost.trim() : "";
        this.mailFrom = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom.trim() : "no-reply@virtualtune.vn";
        this.isDevProfile = environment.acceptsProfiles(Profiles.of("!prod"));
    }

    @Override
    public void sendEmailVerification(String recipientEmail, String recipientName, String garageName,
                                      String verifyLink, int expiryHours) {
        if (isDevProfile) {
            log.info("[Email Verification - DEV] Link ({}h) for {}: {}", expiryHours, recipientEmail, verifyLink);
        } else {
            log.info("[Email Verification] Dispatched verification request for {}", recipientEmail);
        }

        String subject = "[VIRTUAL TUNE] Xác minh email kích hoạt xưởng & 14 ngày dùng thử";
        String body = buildVerificationEmailBody(recipientName, garageName, verifyLink, expiryHours);
        dispatchSmtp(recipientEmail, subject, body, "Email Verification");
    }

    @Override
    public void sendPasswordResetEmail(String recipientEmail, String recipientName, String resetLink, int expiryMinutes) {
        if (isDevProfile) {
            log.info("[Password Reset - DEV] Link ({}m) for {}: {}", expiryMinutes, recipientEmail, resetLink);
        } else {
            log.info("[Password Reset] Dispatched password reset request for {}", recipientEmail);
        }

        String subject = "[VIRTUAL TUNE] Liên kết đặt lại mật khẩu tài khoản xưởng";
        String body = buildResetEmailBody(recipientName, resetLink, expiryMinutes);
        dispatchSmtp(recipientEmail, subject, body, "Password Reset");
    }

    @Override
    public void sendStaffInvitationEmail(String recipientEmail, String recipientName, String garageName,
                                         String inviterName, String roleLabel, String workGroupLabel,
                                         String inviteLink, int expiryDays) {
        if (isDevProfile) {
            log.info("[Staff Invitation - DEV] Link ({}d) for {}: {}", expiryDays, recipientEmail, inviteLink);
        } else {
            log.info("[Staff Invitation] Dispatched staff invitation to {}", recipientEmail);
        }

        String subject = "[VIRTUAL TUNE] Lời mời tham gia xưởng " + garageName;
        String body = buildInvitationEmailBody(
                recipientName, garageName, inviterName, roleLabel, workGroupLabel, inviteLink, expiryDays);
        dispatchSmtp(recipientEmail, subject, body, "Staff Invitation");
    }

    private void dispatchSmtp(String recipientEmail, String subject, String body, String tag) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailHost.isEmpty() || mailSender == null) {
            log.info("[{}] SMTP host is not configured; skipping external SMTP dispatch.", tag);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(recipientEmail);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("[{}] SMTP email dispatched to {}", tag, recipientEmail);
        } catch (MailException ex) {
            log.warn("[{}] Failed to send SMTP email to {}: {}", tag, recipientEmail, ex.getMessage());
        }
    }

    private String buildVerificationEmailBody(String recipientName, String garageName, String verifyLink, int expiryHours) {
        String displayName = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Chủ xưởng";
        String workshop = (garageName != null && !garageName.isBlank()) ? garageName : "của bạn";
        return "Xin chào " + displayName + ",\n\n"
                + "Cảm ơn bạn đã đăng ký xưởng \"" + workshop + "\" trên nền tảng VIRTUAL TUNE.\n"
                + "Vui lòng bấm vào liên kết dùng một lần dưới đây để xác minh email và bắt đầu ngay 14 ngày dùng thử miễn phí (quyền lợi gói Pro):\n\n"
                + verifyLink + "\n\n"
                + "Liên kết có hiệu lực trong " + expiryHours + " giờ.\n"
                + "Nếu không phải bạn yêu cầu, hãy bỏ qua email này.\n\n"
                + "Trân trọng,\nĐội ngũ VIRTUAL TUNE";
    }

    private String buildResetEmailBody(String recipientName, String resetLink, int expiryMinutes) {
        String displayName = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Quý khách";
        return "Xin chào " + displayName + ",\n\n"
                + "Hệ thống VIRTUAL TUNE vừa nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.\n"
                + "Vui lòng mở liên kết dùng một lần dưới đây (hiệu lực trong " + expiryMinutes + " phút):\n\n"
                + resetLink + "\n\n"
                + "Nếu không phải bạn yêu cầu, hãy bỏ qua email này.\n\n"
                + "Trân trọng,\nĐội ngũ VIRTUAL TUNE";
    }

    private String buildInvitationEmailBody(String recipientName, String garageName, String inviterName,
                                            String roleLabel, String workGroupLabel, String inviteLink, int expiryDays) {
        String displayName = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Bạn";
        String inviter = (inviterName != null && !inviterName.isBlank()) ? inviterName : "Chủ xưởng";
        return "Xin chào " + displayName + ",\n\n"
                + inviter + " vừa mời bạn tham gia xưởng \"" + garageName + "\" trên VIRTUAL TUNE.\n"
                + "• Vai trò: " + roleLabel + "\n"
                + "• Nhóm công việc: " + workGroupLabel + "\n\n"
                + "Vui lòng mở liên kết dưới đây để tự đặt mật khẩu và kích hoạt tài khoản (hiệu lực trong " + expiryDays + " ngày):\n\n"
                + inviteLink + "\n\n"
                + "Nếu không phải bạn hoặc bạn không nhận lời mời này, hãy bỏ qua email này.\n\n"
                + "Trân trọng,\nĐội ngũ VIRTUAL TUNE";
    }
}
