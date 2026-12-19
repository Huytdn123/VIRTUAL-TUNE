package com.virtualtune.service.impl;

import com.virtualtune.dto.*;
import com.virtualtune.exception.ApiBusinessException;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.EmailVerificationToken;
import com.virtualtune.model.Garage;
import com.virtualtune.model.User;
import com.virtualtune.repository.*;
import com.virtualtune.security.JwtUtil;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.service.EmailNotificationService;
import com.virtualtune.service.EmailVerificationService;
import com.virtualtune.service.RateLimitService;
import com.virtualtune.service.SubscriptionService;
import com.virtualtune.util.TokenCodecUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class EmailVerificationServiceImpl implements EmailVerificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailVerificationServiceImpl.class);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int VERIFICATION_EXPIRY_HOURS = 24;
    private static final int UNVERIFIED_RETENTION_DAYS = 7;
    private static final long RESEND_COOLDOWN_SECONDS = 60L;

    private final EmailVerificationTokenRepository tokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final StaffInvitationRepository staffInvitationRepository;
    private final UserRepository userRepository;
    private final GarageRepository garageRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionService subscriptionService;
    private final EmailNotificationService emailNotificationService;
    private final RateLimitService rateLimitService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final String defaultFrontendBaseUrl;
    private final boolean exposeDevLink;

    public EmailVerificationServiceImpl(
            EmailVerificationTokenRepository tokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            StaffInvitationRepository staffInvitationRepository,
            UserRepository userRepository,
            GarageRepository garageRepository,
            SubscriptionRepository subscriptionRepository,
            SubscriptionService subscriptionService,
            EmailNotificationService emailNotificationService,
            RateLimitService rateLimitService,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            Environment environment,
            @Value("${app.frontend.base-url:http://localhost:5173}") String defaultFrontendBaseUrl,
            @Value("${app.auth.expose-dev-reset-link:true}") boolean exposeDevLink) {
        this.tokenRepository = tokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.staffInvitationRepository = staffInvitationRepository;
        this.userRepository = userRepository;
        this.garageRepository = garageRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.subscriptionService = subscriptionService;
        this.emailNotificationService = emailNotificationService;
        this.rateLimitService = rateLimitService;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.defaultFrontendBaseUrl = TokenCodecUtil.trimTrailingSlashes(defaultFrontendBaseUrl);
        this.exposeDevLink = exposeDevLink && environment.acceptsProfiles(Profiles.of("!prod"));
    }

    @Override
    @Transactional
    public String createAndSendVerificationToken(User user, String frontendOrigin) {
        invalidateUnusedTokens(user.getUserId());

        String rawToken = TokenCodecUtil.generateRawUrlToken();
        String tokenHash = TokenCodecUtil.sha256Hex(rawToken);
        LocalDateTime expiresAt = LocalDateTime.now(VN_ZONE).plusHours(VERIFICATION_EXPIRY_HOURS);
        tokenRepository.save(new EmailVerificationToken(user, tokenHash, expiresAt));

        String baseUrl = TokenCodecUtil.resolveSafeFrontendOrigin(frontendOrigin, defaultFrontendBaseUrl, exposeDevLink);
        String verifyLink = baseUrl + "/verify-email?token=" + rawToken;
        String garageName = user.getGarage() != null ? user.getGarage().getGarageName() : "VIRTUAL TUNE";
        emailNotificationService.sendEmailVerification(
                user.getEmail(), user.getFullName(), garageName, verifyLink, VERIFICATION_EXPIRY_HOURS);

        return exposeDevLink ? verifyLink : null;
    }

    @Override
    @Transactional(readOnly = true)
    public TokenValidationResponse validateToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_INVALID",
                    "Liên kết xác minh không hợp lệ hoặc bị thiếu.");
        }
        String tokenHash = TokenCodecUtil.sha256Hex(rawToken.trim());
        EmailVerificationToken token = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ApiBusinessException(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_INVALID",
                        "Liên kết xác minh không hợp lệ, đã hết hạn hoặc đã được sử dụng."));

        if (Boolean.TRUE.equals(token.getUsed())) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_USED",
                    "Liên kết xác minh này đã được sử dụng.");
        }
        if (token.isExpired()) {
            String email = token.getUser() != null ? token.getUser().getEmail() : null;
            throw ApiBusinessException.withEmail(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_EXPIRED",
                    "Liên kết xác minh đã hết hạn sau 24 giờ. Vui lòng gửi lại liên kết mới.", email);
        }
        User user = token.getUser();
        return new TokenValidationResponse(true, user != null ? user.getEmail() : null,
                token.getExpiresAt(), "Liên kết xác minh hợp lệ.");
    }

    @Override
    @Transactional
    public LoginResponse verifyEmailToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_INVALID",
                    "Liên kết xác minh không hợp lệ hoặc bị thiếu.");
        }
        String tokenHash = TokenCodecUtil.sha256Hex(rawToken.trim());
        EmailVerificationToken token = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ApiBusinessException(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_INVALID",
                        "Liên kết xác minh không hợp lệ, đã hết hạn hoặc đã được sử dụng."));

        String tokenEmail = token.getUser() != null ? token.getUser().getEmail() : null;
        if (Boolean.TRUE.equals(token.getUsed())) {
            throw ApiBusinessException.withEmail(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_USED",
                    "Liên kết xác minh này đã được sử dụng.", tokenEmail);
        }
        if (token.isExpired()) {
            throw ApiBusinessException.withEmail(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_EXPIRED",
                    "Liên kết xác minh đã hết hạn sau 24 giờ. Vui lòng yêu cầu gửi lại liên kết mới.", tokenEmail);
        }

        User user = token.getUser();
        if (user == null) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "VERIFICATION_TOKEN_INVALID",
                    "Tài khoản liên kết không tồn tại.");
        }

        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        token.setUsed(true);
        token.setUsedAt(now);
        tokenRepository.save(token);
        invalidateUnusedTokens(user.getUserId());

        completeUserVerificationAndStartTrial(user, now);

        return buildLoginResponse("Xác minh email thành công! Đã kích hoạt 14 ngày dùng thử miễn phí gói Pro.", user);
    }

    @Override
    @Transactional
    public RegisterGarageResponse resendVerificationEmail(ResendVerificationRequest request, String clientIp) {
        if (request == null || request.getEmail() == null || request.getEmail().isBlank()) {
            throw new BadRequestException("Vui lòng cung cấp địa chỉ email cần gửi lại xác minh.");
        }
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        rateLimitService.checkSlidingWindow("resend-verify-ip:" + clientIp, 15, 300,
                "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.");
        rateLimitService.checkCooldown("resend-verify-email:" + email, RESEND_COOLDOWN_SECONDS,
                "Vui lòng đợi đủ 60 giây trước khi gửi lại email xác minh.");

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chờ xác minh với email này."));

        if (user.isEmailVerified()) {
            throw new ApiBusinessException(HttpStatus.CONFLICT, "EMAIL_ALREADY_VERIFIED",
                    "Email này đã được xác minh trước đó. Vui lòng đăng nhập.");
        }

        String devLink = createAndSendVerificationToken(user, request.getFrontendOrigin());
        String garageName = user.getGarage() != null ? user.getGarage().getGarageName() : "";
        return new RegisterGarageResponse(
                true,
                true,
                "Đã gửi lại liên kết xác minh mới tới " + email + " (hiệu lực 24 giờ).",
                email,
                garageName,
                VERIFICATION_EXPIRY_HOURS,
                devLink
        );
    }

    @Override
    @Transactional
    public RegisterGarageResponse changeUnverifiedEmail(ChangeUnverifiedEmailRequest request, String clientIp) {
        if (request == null || isBlank(request.getOldEmail()) || isBlank(request.getNewEmail()) || isBlank(request.getPassword())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ email hiện tại, email mới và mật khẩu xác nhận.");
        }
        rateLimitService.checkSlidingWindow("change-verify-ip:" + clientIp, 10, 300,
                "Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.");

        String oldEmail = request.getOldEmail().trim().toLowerCase(Locale.ROOT);
        String newEmail = request.getNewEmail().trim().toLowerCase(Locale.ROOT);
        if (!isValidEmail(newEmail)) {
            throw new BadRequestException("Địa chỉ email mới không đúng định dạng.");
        }
        if (oldEmail.equalsIgnoreCase(newEmail)) {
            throw new BadRequestException("Email mới phải khác với email hiện tại.");
        }

        User user = userRepository.findByEmailIgnoreCase(oldEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chờ xác minh."));

        if (user.isEmailVerified()) {
            throw new ApiBusinessException(HttpStatus.CONFLICT, "EMAIL_ALREADY_VERIFIED",
                    "Tài khoản đã xác minh email, không thể đổi email tại màn hình này.");
        }
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ApiBusinessException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS",
                    "Mật khẩu xác nhận không đúng.");
        }
        if (userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new ApiBusinessException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS",
                    "Email mới này đã được sử dụng bởi tài khoản khác.");
        }

        user.setEmail(newEmail);
        userRepository.save(user);

        Garage garage = user.getGarage();
        if (garage != null && oldEmail.equalsIgnoreCase(garage.getEmail())) {
            garage.setEmail(newEmail);
            garageRepository.save(garage);
        }

        String devLink = createAndSendVerificationToken(user, request.getFrontendOrigin());
        return new RegisterGarageResponse(
                true,
                true,
                "Đã cập nhật sang " + newEmail + " và gửi liên kết xác minh mới.",
                newEmail,
                garage != null ? garage.getGarageName() : "",
                VERIFICATION_EXPIRY_HOURS,
                devLink
        );
    }

    @Override
    @Transactional
    public UserDTO adminVerifyUserManually(Long userId) {
        if (!SecurityUtils.isAdmin()) {
            throw new ForbiddenException("Chỉ Quản trị viên nền tảng (ADMIN) mới có quyền xác minh thủ công.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));

        if (!user.isEmailVerified()) {
            LocalDateTime now = LocalDateTime.now(VN_ZONE);
            invalidateUnusedTokens(user.getUserId());
            completeUserVerificationAndStartTrial(user, now);
        }

        UserDTO dto = UserDTO.fromEntity(user);
        if (user.getGarage() != null) {
            dto.setSubscription(subscriptionService.getSubscriptionInfo(user.getGarage().getGarageId()));
        }
        return dto;
    }

    @Override
    @Transactional
    public int purgeExpiredUnverifiedAccounts() {
        LocalDateTime cutoff = LocalDateTime.now(VN_ZONE).minusDays(UNVERIFIED_RETENTION_DAYS);
        List<User> staleUsers = userRepository.findByEmailVerifiedAtIsNullAndCreatedAtBefore(cutoff);
        int deletedCount = 0;

        for (User stale : staleUsers) {
            if ("PENDING".equalsIgnoreCase(stale.getStatus())) {
                // Pending staff invitations are managed via the 7-day invitation lifecycle
                continue;
            }
            Garage garage = stale.getGarage();
            Long userId = stale.getUserId();

            tokenRepository.deleteByUser_UserId(userId);
            passwordResetTokenRepository.deleteByUser_UserId(userId);
            staffInvitationRepository.deleteByUser_UserId(userId);
            userRepository.delete(stale);
            userRepository.flush();

            if (garage != null) {
                Integer gId = garage.getGarageId();
                boolean hasOtherUsers = userRepository.countByGarage_GarageId(gId) > 0;
                boolean hasSubscription = subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(gId).isPresent();
                if (!hasOtherUsers && !hasSubscription) {
                    garageRepository.delete(garage);
                }
            }
            deletedCount++;
        }

        if (deletedCount > 0) {
            log.info("[Cleanup] Purged {} unverified account(s) older than {} days.", deletedCount, UNVERIFIED_RETENTION_DAYS);
        }
        return deletedCount;
    }

    private void completeUserVerificationAndStartTrial(User user, LocalDateTime now) {
        user.setEmailVerifiedAt(now);
        if (!"LOCKED".equalsIgnoreCase(user.getStatus()) && !"ARCHIVED".equalsIgnoreCase(user.getStatus())) {
            user.setStatus("ACTIVE");
        }
        user.setLastLogin(now);
        userRepository.save(user);

        Garage garage = user.getGarage();
        if (garage != null && subscriptionService.getLatestSubscription(garage.getGarageId()).isEmpty()) {
            subscriptionService.createTrialSubscription(garage);
        }
    }

    private void invalidateUnusedTokens(Long userId) {
        List<EmailVerificationToken> active = tokenRepository.findByUser_UserIdAndUsedFalse(userId);
        if (!active.isEmpty()) {
            LocalDateTime now = LocalDateTime.now(VN_ZONE);
            for (EmailVerificationToken t : active) {
                t.setUsed(true);
                t.setUsedAt(now);
            }
            tokenRepository.saveAll(active);
        }
    }

    private LoginResponse buildLoginResponse(String message, User user) {
        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        UserDTO dto = UserDTO.fromEntity(user);
        if (gId != null) {
            dto.setSubscription(subscriptionService.getSubscriptionInfo(gId));
        }
        List<String> perms = new ArrayList<>();
        if (user.getRole() != null && user.getRole().getPermissions() != null) {
            user.getRole().getPermissions().forEach(p -> perms.add(p.getPermissionCode()));
        }
        String roleCode = user.getRole() != null ? user.getRole().getRoleCode() : "GUEST";
        String jwt = jwtUtil.generateToken(user.getUserId(), user.getUsername(), roleCode, gId, perms, user.getTokenVersion());
        return LoginResponse.success(message, jwt, dto);
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }

    private boolean isValidEmail(String email) {
        if (email == null || email.isEmpty() || email.contains(" ")) return false;
        int at = email.indexOf('@');
        if (at <= 0 || at != email.lastIndexOf('@')) return false;
        String domain = email.substring(at + 1);
        int dot = domain.lastIndexOf('.');
        return dot > 0 && dot < domain.length() - 1;
    }
}
