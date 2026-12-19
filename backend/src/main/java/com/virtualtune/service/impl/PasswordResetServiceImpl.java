package com.virtualtune.service.impl;

import com.virtualtune.dto.ForgotPasswordRequest;
import com.virtualtune.dto.ForgotPasswordResponse;
import com.virtualtune.dto.ResetPasswordRequest;
import com.virtualtune.dto.TokenValidationResponse;
import com.virtualtune.exception.ApiBusinessException;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.PasswordResetToken;
import com.virtualtune.model.User;
import com.virtualtune.repository.PasswordResetTokenRepository;
import com.virtualtune.repository.UserRepository;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.EmailNotificationService;
import com.virtualtune.service.PasswordResetService;
import com.virtualtune.service.RateLimitService;
import com.virtualtune.util.TokenCodecUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class PasswordResetServiceImpl implements PasswordResetService {

    private static final String GENERIC_RESET_RESPONSE =
            "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi và có hiệu lực trong ";
    private static final String INVALID_OR_EXPIRED_MSG =
            "Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng.";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final long RESEND_COOLDOWN_SECONDS = 60L;
    private static final long MIN_RESPONSE_FLOOR_MS = 85L;

    private final PasswordResetTokenRepository tokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailNotificationService emailNotificationService;
    private final RateLimitService rateLimitService;
    private final int expiryMinutes;
    private final String defaultFrontendBaseUrl;
    private final boolean exposeDevResetLink;

    public PasswordResetServiceImpl(
            PasswordResetTokenRepository tokenRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EmailNotificationService emailNotificationService,
            RateLimitService rateLimitService,
            Environment environment,
            @Value("${app.auth.reset-token-expiry-minutes:30}") int expiryMinutes,
            @Value("${app.frontend.base-url:http://localhost:5173}") String defaultFrontendBaseUrl,
            @Value("${app.auth.expose-dev-reset-link:true}") boolean exposeDevResetLink) {
        this.tokenRepository = tokenRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailNotificationService = emailNotificationService;
        this.rateLimitService = rateLimitService;
        this.expiryMinutes = expiryMinutes > 0 ? expiryMinutes : 30;
        this.defaultFrontendBaseUrl = TokenCodecUtil.trimTrailingSlashes(defaultFrontendBaseUrl);
        this.exposeDevResetLink = exposeDevResetLink && environment.acceptsProfiles(Profiles.of("!prod"));
    }

    @Override
    @Transactional
    public ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request) {
        return requestPasswordReset(request, "local");
    }

    @Override
    @Transactional
    public ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request, String clientIp) {
        long startedNs = System.nanoTime();
        if (request == null || request.getEmail() == null || request.getEmail().isBlank()) {
            throw new BadRequestException("Vui lòng nhập địa chỉ email.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        rateLimitService.checkSlidingWindow("forgot-ip:" + clientIp, 15, 300,
                "Bạn đã gửi quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau ít phút.");
        // Apply 60s cooldown per email key unconditionally so non-existent emails behave identically
        rateLimitService.checkCooldown("forgot-email:" + normalizedEmail, RESEND_COOLDOWN_SECONDS,
                "Vui lòng đợi đủ 60 giây trước khi gửi lại yêu cầu đặt lại mật khẩu.");

        String message = GENERIC_RESET_RESPONSE + expiryMinutes + " phút.";
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);

        if (userOpt.isEmpty() || !"ACTIVE".equalsIgnoreCase(userOpt.get().getStatus())) {
            // Perform dummy token generation/hash and pad timing so timing does not leak email existence
            TokenCodecUtil.sha256Hex(TokenCodecUtil.generateRawUrlToken());
            enforceMinimumResponseDuration(startedNs);
            return new ForgotPasswordResponse(true, message, expiryMinutes, null);
        }

        User user = userOpt.get();
        String resetLink = generateAndDispatchResetLink(user, request.getFrontendOrigin());
        enforceMinimumResponseDuration(startedNs);

        String devPreview = exposeDevResetLink ? resetLink : null;
        return new ForgotPasswordResponse(true, message, expiryMinutes, devPreview);
    }

    @Override
    @Transactional
    public ForgotPasswordResponse sendDirectResetForStaff(Long staffUserId, String frontendOrigin) {
        UserPrincipal owner = SecurityUtils.getCurrentUser();
        if (owner == null || !"GARAGE_OWNER".equalsIgnoreCase(owner.getRole()) || owner.getGarageId() == null) {
            throw new ForbiddenException("Chỉ chủ xưởng mới có quyền gửi liên kết đặt lại mật khẩu cho nhân viên.");
        }

        User staff = userRepository.findById(staffUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên ID: " + staffUserId));

        if (staff.getGarage() == null || !owner.getGarageId().equals(staff.getGarage().getGarageId())) {
            throw new ForbiddenException("Không thể thao tác với tài khoản thuộc xưởng khác.");
        }
        if ("PENDING".equalsIgnoreCase(staff.getStatus()) || "ARCHIVED".equalsIgnoreCase(staff.getStatus())) {
            throw new BadRequestException("Chỉ có thể gửi liên kết đặt lại mật khẩu cho nhân viên đã kích hoạt.");
        }

        rateLimitService.checkCooldown("staff-reset:" + staff.getUserId(), RESEND_COOLDOWN_SECONDS,
                "Vui lòng đợi 60 giây trước khi gửi lại liên kết đặt lại mật khẩu cho nhân viên này.");

        String resetLink = generateAndDispatchResetLink(staff, frontendOrigin);
        String devPreview = exposeDevResetLink ? resetLink : null;
        return new ForgotPasswordResponse(
                true,
                "Đã gửi liên kết đặt lại mật khẩu tới " + staff.getEmail() + " (hiệu lực " + expiryMinutes + " phút).",
                expiryMinutes,
                devPreview
        );
    }

    @Override
    @Transactional(readOnly = true)
    public TokenValidationResponse validateResetToken(String rawToken) {
        PasswordResetToken resetToken = findValidActiveResetToken(rawToken);
        User user = resetToken.getUser();
        return new TokenValidationResponse(
                true,
                user != null ? user.getEmail() : null,
                resetToken.getExpiresAt(),
                "Liên kết đặt lại mật khẩu hợp lệ."
        );
    }

    @Override
    @Transactional
    public String resetPassword(ResetPasswordRequest request) {
        validateResetRequest(request);
        PasswordResetToken resetToken = findValidActiveResetToken(request.getToken());
        User user = resetToken.getUser();

        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        resetToken.setUsed(true);
        resetToken.setUsedAt(now);
        tokenRepository.save(resetToken);

        // Invalidate all other unused reset tokens for this user
        invalidateExistingUnusedTokens(user.getUserId());

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        // Sign out all active JWT sessions (AUTH-09)
        user.incrementTokenVersion();
        userRepository.save(user);

        return user.getEmail();
    }

    @Override
    @Transactional
    public void deleteTokensForUser(Long userId) {
        if (userId != null) {
            tokenRepository.deleteByUser_UserId(userId);
        }
    }

    private String generateAndDispatchResetLink(User user, String frontendOrigin) {
        invalidateExistingUnusedTokens(user.getUserId());

        String rawToken = TokenCodecUtil.generateRawUrlToken();
        String tokenHash = TokenCodecUtil.sha256Hex(rawToken);
        LocalDateTime expiresAt = LocalDateTime.now(VN_ZONE).plusMinutes(expiryMinutes);
        tokenRepository.save(new PasswordResetToken(user, tokenHash, expiresAt));

        String baseUrl = TokenCodecUtil.resolveSafeFrontendOrigin(
                frontendOrigin, defaultFrontendBaseUrl, exposeDevResetLink);
        String resetLink = baseUrl + "/reset-password?token=" + rawToken;
        emailNotificationService.sendPasswordResetEmail(user.getEmail(), user.getFullName(), resetLink, expiryMinutes);
        return resetLink;
    }

    private PasswordResetToken findValidActiveResetToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "RESET_TOKEN_INVALID", INVALID_OR_EXPIRED_MSG);
        }
        String tokenHash = TokenCodecUtil.sha256Hex(rawToken.trim());
        PasswordResetToken resetToken = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ApiBusinessException(
                        HttpStatus.BAD_REQUEST, "RESET_TOKEN_INVALID", INVALID_OR_EXPIRED_MSG));

        if (Boolean.TRUE.equals(resetToken.getUsed())) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "RESET_TOKEN_USED", INVALID_OR_EXPIRED_MSG);
        }
        if (resetToken.isExpired()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "RESET_TOKEN_EXPIRED", INVALID_OR_EXPIRED_MSG);
        }
        User user = resetToken.getUser();
        if (user == null || "ARCHIVED".equalsIgnoreCase(user.getStatus()) || "LOCKED".equalsIgnoreCase(user.getStatus())) {
            throw new ApiBusinessException(HttpStatus.FORBIDDEN, "ACCOUNT_LOCKED",
                    "Tài khoản đã bị khóa hoặc ngừng hoạt động, vui lòng liên hệ chủ xưởng.");
        }
        return resetToken;
    }

    private void validateResetRequest(ResetPasswordRequest request) {
        if (request == null || request.getToken() == null || request.getToken().isBlank()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "RESET_TOKEN_INVALID", INVALID_OR_EXPIRED_MSG);
        }
        String newPwd = request.getNewPassword();
        if (newPwd == null || newPwd.length() < 8) {
            throw new BadRequestException("Mật khẩu mới phải có ít nhất 8 ký tự.");
        }
        if (request.getConfirmPassword() != null && !request.getConfirmPassword().isBlank()
                && !newPwd.equals(request.getConfirmPassword())) {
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

    private void enforceMinimumResponseDuration(long startedNs) {
        long elapsedMs = (System.nanoTime() - startedNs) / 1_000_000L;
        long remainingMs = MIN_RESPONSE_FLOOR_MS - elapsedMs;
        if (remainingMs > 2L) {
            try {
                Thread.sleep(remainingMs);
            } catch (InterruptedException _) {
                Thread.currentThread().interrupt();
            }
        }
    }
}
