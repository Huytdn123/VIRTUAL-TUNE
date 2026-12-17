package com.virtualtune.service.impl;

import com.virtualtune.service.EmailNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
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

    public EmailNotificationServiceImpl(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${spring.mail.username:no-reply@virtualtune.vn}") String mailFrom) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailHost = mailHost != null ? mailHost.trim() : "";
        this.mailFrom = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom.trim() : "no-reply@virtualtune.vn";
    }

    @Override
    public void sendPasswordResetEmail(String recipientEmail, String recipientName, String resetLink, int expiryMinutes) {
        log.info("[Password Reset] Generated one-time reset link (expires in {} min) for {}: {}",
                expiryMinutes, recipientEmail, resetLink);

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailHost.isEmpty() || mailSender == null) {
            log.info("[Password Reset] SMTP host is not configured; skipping external SMTP dispatch.");
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(recipientEmail);
            message.setSubject("[VIRTUAL TUNE] Liên kết đặt lại mật khẩu tài khoản xưởng");
            message.setText(buildResetEmailBody(recipientName, resetLink, expiryMinutes));
            mailSender.send(message);
            log.info("[Password Reset] SMTP email dispatched to {}", recipientEmail);
        } catch (MailException ex) {
            log.warn("[Password Reset] Failed to send SMTP email to {}: {}", recipientEmail, ex.getMessage());
        }
    }

    private String buildResetEmailBody(String recipientName, String resetLink, int expiryMinutes) {
        String displayName = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Quý khách";
        return "Xin chào " + displayName + ",\n\n"
                + "Hệ thống VIRTUAL TUNE vừa nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.\n"
                + "Vui lòng mở liên kết dùng một lần dưới đây (hiệu lực trong " + expiryMinutes + " phút):\n\n"
                + resetLink + "\n\n"
                + "Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.\n\n"
                + "Trân trọng,\nĐội ngũ VIRTUAL TUNE";
    }
}
