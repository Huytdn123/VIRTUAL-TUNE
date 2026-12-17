package com.virtualtune.service.impl;

import com.virtualtune.dto.ForgotPasswordRequest;
import com.virtualtune.dto.ForgotPasswordResponse;
import com.virtualtune.dto.ResetPasswordRequest;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.model.PasswordResetToken;
import com.virtualtune.model.User;
import com.virtualtune.repository.PasswordResetTokenRepository;
import com.virtualtune.repository.UserRepository;
import com.virtualtune.service.EmailNotificationService;
import com.virtualtune.service.PasswordResetService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

@Service
public class PasswordResetServiceImpl implements PasswordResetService {

    private static final String GENERIC_RESET_RESPONSE =
            "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi và có hiệu lực trong ";
    private static final String INVALID_OR_EXPIRED_MSG =
            "Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng.";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final PasswordResetTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailNotificationService emailNotificationService;
    private final SecureRandom secureRandom = new SecureRandom();
    private final int expiryMinutes;
    private final String defaultFrontendBaseUrl;
    private final boolean exposeDevResetLink;

    public PasswordResetServiceImpl(
            PasswordResetTokenRepository tokenRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EmailNotificationService emailNotificationService,
            Environment environment,
            @Value("${app.auth.reset-token-expiry-minutes:30}") int expiryMinutes,
            @Value("${app.frontend.base-url:http://localhost:5173}") String defaultFrontendBaseUrl,
            @Value("${app.auth.expose-dev-reset-link:true}") boolean exposeDevResetLink) {
        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailNotificationService = emailNotificationService;
        this.expiryMinutes = expiryMinutes > 0 ? expiryMinutes : 30;
        this.defaultFrontendBaseUrl = trimTrailingSlashes(defaultFrontendBaseUrl);
        this.exposeDevResetLink = exposeDevResetLink && environment.acceptsProfiles(Profiles.of("!prod"));
    }

    @Override
    @Transactional
    public ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request) {
        if (request == null || request.getEmail() == null || request.getEmail().isBlank()) {
            throw new BadRequestException("Vui lòng nhập địa chỉ email.");
        }

        String normalizedEmail = request.getEmail().trim();
        String message = GENERIC_RESET_RESPONSE + expiryMinutes + " phút.";
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);

        if (userOpt.isEmpty() || !"ACTIVE".equalsIgnoreCase(userOpt.get().getStatus())) {
            return new ForgotPasswordResponse(true, message, expiryMinutes, null);
        }

        User user = userOpt.get();
        invalidateExistingUnusedTokens(user.getUserId());

        String rawToken = generateRawToken();
        String tokenHash = sha256Hex(rawToken);
        LocalDateTime expiresAt = LocalDateTime.now(VN_ZONE).plusMinutes(expiryMinutes);
        tokenRepository.save(new PasswordResetToken(user, tokenHash, expiresAt));

        String baseUrl = resolveSafeFrontendOrigin(request.getFrontendOrigin());
        String resetLink = baseUrl + "/reset-password?token=" + rawToken;
        emailNotificationService.sendPasswordResetEmail(user.getEmail(), user.getFullName(), resetLink, expiryMinutes);

        String devPreview = exposeDevResetLink ? resetLink : null;
        return new ForgotPasswordResponse(true, message, expiryMinutes, devPreview);
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        validateResetRequest(request);

        String tokenHash = sha256Hex(request.getToken().trim());
        PasswordResetToken resetToken = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BadRequestException(INVALID_OR_EXPIRED_MSG));

        if (Boolean.TRUE.equals(resetToken.getUsed()) || resetToken.isExpired()) {
            throw new BadRequestException(INVALID_OR_EXPIRED_MSG);
        }

        User user = resetToken.getUser();
        if (user == null || !"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new BadRequestException("Tài khoản không khả dụng hoặc đã bị khóa.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        resetToken.setUsedAt(LocalDateTime.now(VN_ZONE));
        tokenRepository.save(resetToken);
    }

    @Override
    @Transactional
    public void deleteTokensForUser(Long userId) {
        if (userId != null) {
            tokenRepository.deleteByUser_UserId(userId);
        }
    }

    private void validateResetRequest(ResetPasswordRequest request) {
        if (request == null || request.getToken() == null || request.getToken().isBlank()) {
            throw new BadRequestException(INVALID_OR_EXPIRED_MSG);
        }
        String newPwd = request.getNewPassword();
        if (newPwd == null || newPwd.length() < 6) {
            throw new BadRequestException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }
        if (request.getConfirmPassword() != null && !newPwd.equals(request.getConfirmPassword())) {
            throw new BadRequestException("Mật khẩu xác nhận không khớp.");
        }
    }

    private void invalidateExistingUnusedTokens(Long userId) {
        List<PasswordResetToken> activeTokens = tokenRepository.findByUser_UserIdAndUsedFalse(userId);
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        for (PasswordResetToken t : activeTokens) {
            t.setUsed(true);
            t.setUsedAt(now);
        }
        if (!activeTokens.isEmpty()) {
            tokenRepository.saveAll(activeTokens);
        }
    }

    private String generateRawToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm is unavailable", ex);
        }
    }

    private String resolveSafeFrontendOrigin(String candidateOrigin) {
        if (exposeDevResetLink && candidateOrigin != null) {
            String trimmed = trimTrailingSlashes(candidateOrigin.trim());
            if (trimmed.startsWith("http://localhost:") || trimmed.startsWith("http://127.0.0.1:")) {
                return trimmed;
            }
        }
        return defaultFrontendBaseUrl;
    }

    private String trimTrailingSlashes(String url) {
        if (url == null || url.isBlank()) {
            return "http://localhost:5173";
        }
        String clean = url.trim();
        while (clean.endsWith("/")) {
            clean = clean.substring(0, clean.length() - 1);
        }
        return clean;
    }
}
