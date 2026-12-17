package com.virtualtune.service.impl;

import com.virtualtune.dto.*;
import com.virtualtune.exception.*;
import com.virtualtune.model.Garage;
import com.virtualtune.model.Role;
import com.virtualtune.model.StaffInvitation;
import com.virtualtune.model.User;
import com.virtualtune.repository.*;
import com.virtualtune.security.JwtUtil;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.EmailNotificationService;
import com.virtualtune.service.StaffInvitationService;
import com.virtualtune.service.SubscriptionService;
import com.virtualtune.util.TokenCodecUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

@Service
public class StaffInvitationServiceImpl implements StaffInvitationService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int INVITE_EXPIRY_DAYS = 7;
    private static final String READ_ONLY_MSG = "Xưởng đang ở chế độ chỉ xem. Gia hạn gói để mở lại.";
    private static final String DEFAULT_AVATAR = "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150";
    private static final Set<String> ASSIGNABLE_ROLES = Set.of("STAFF", "LEAD_TECHNICIAN");
    private static final Set<String> WORK_GROUPS = Set.of("SALES", "TECHNICIAN");

    private final StaffInvitationRepository invitationRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final GarageRepository garageRepository;
    private final SubscriptionService subscriptionService;
    private final EmailNotificationService emailNotificationService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final SecureRandom secureRandom = new SecureRandom();
    private final String defaultFrontendBaseUrl;
    private final boolean exposeDevLink;

    public StaffInvitationServiceImpl(
            StaffInvitationRepository invitationRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            GarageRepository garageRepository,
            SubscriptionService subscriptionService,
            EmailNotificationService emailNotificationService,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            Environment environment,
            @Value("${app.frontend.base-url:http://localhost:5173}") String defaultFrontendBaseUrl,
            @Value("${app.auth.expose-dev-reset-link:true}") boolean exposeDevLink) {
        this.invitationRepository = invitationRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.garageRepository = garageRepository;
        this.subscriptionService = subscriptionService;
        this.emailNotificationService = emailNotificationService;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.defaultFrontendBaseUrl = TokenCodecUtil.trimTrailingSlashes(defaultFrontendBaseUrl);
        this.exposeDevLink = exposeDevLink && environment.acceptsProfiles(Profiles.of("!prod"));
    }

    @Override
    @Transactional
    public InviteStaffResponse inviteStaff(InviteStaffRequest request) {
        UserPrincipal ownerPrincipal = requireGarageOwner();
        Integer garageId = ownerPrincipal.getGarageId();
        requireGarageWritable(garageId);

        validateInviteInput(request);
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String roleCode = request.getRole().trim().toUpperCase(Locale.ROOT);
        String workGroup = normalizeWorkGroup(request.getWorkGroup(), roleCode);

        Garage garage = garageRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy xưởng."));
        User ownerEntity = userRepository.findById(ownerPrincipal.getUserId()).orElse(null);

        syncExpiredPendingInvitations(garageId);
        enforceStaffSeatAvailable(garage, null);

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiBusinessException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS",
                    "Email '" + email + "' đã tồn tại trong hệ thống.");
        }

        Role role = roleRepository.findByRoleCode(roleCode)
                .orElseThrow(() -> new ResourceNotFoundException("Vai trò không tồn tại: " + roleCode));

        User pendingUser = new User();
        pendingUser.setUsername(generateUniqueUsernameFromEmail(email));
        pendingUser.setPasswordHash(passwordEncoder.encode(TokenCodecUtil.generateRawUrlToken()));
        pendingUser.setFullName(request.getFullName().trim());
        pendingUser.setEmail(email);
        pendingUser.setRole(role);
        pendingUser.setWorkGroup(workGroup);
        pendingUser.setGarage(garage);
        pendingUser.setAvatarUrl(DEFAULT_AVATAR);
        pendingUser.setStatus("PENDING");
        pendingUser.setEmailVerifiedAt(null);
        pendingUser.setTokenVersion(0);
        User savedUser = userRepository.save(pendingUser);

        String rawToken = TokenCodecUtil.generateRawUrlToken();
        LocalDateTime expiresAt = LocalDateTime.now(VN_ZONE).plusDays(INVITE_EXPIRY_DAYS);

        StaffInvitation invitation = new StaffInvitation();
        invitation.setGarage(garage);
        invitation.setUser(savedUser);
        invitation.setInvitedBy(ownerEntity);
        invitation.setEmail(email);
        invitation.setFullName(savedUser.getFullName());
        invitation.setRoleCode(roleCode);
        invitation.setWorkGroup(workGroup);
        invitation.setTokenHash(TokenCodecUtil.sha256Hex(rawToken));
        invitation.setStatus(StaffInvitation.STATUS_PENDING);
        invitation.setExpiresAt(expiresAt);
        StaffInvitation savedInvite = invitationRepository.save(invitation);

        String inviteLink = dispatchInvitationEmail(savedInvite, garage, ownerPrincipal.getFullName(),
                rawToken, request.getFrontendOrigin());

        UserDTO dto = UserDTO.fromEntity(savedUser);
        dto.setInvitationId(savedInvite.getInvitationId());
        dto.setInvitationExpiresAt(savedInvite.getExpiresAt());
        dto.setInvitationExpired(false);

        return new InviteStaffResponse(
                true,
                "Đã gửi lời mời tham gia xưởng tới " + email + " (hiệu lực 7 ngày).",
                dto,
                savedInvite.getInvitationId(),
                savedInvite.getExpiresAt(),
                exposeDevLink ? inviteLink : null
        );
    }

    @Override
    @Transactional
    public InviteStaffResponse resendInvitation(Long invitationOrUserId, String frontendOrigin) {
        UserPrincipal ownerPrincipal = requireGarageOwner();
        Integer garageId = ownerPrincipal.getGarageId();
        requireGarageWritable(garageId);

        StaffInvitation existing = resolveGarageInvitation(invitationOrUserId, garageId);
        User pendingUser = existing.getUser();
        if (pendingUser == null || !"PENDING".equalsIgnoreCase(pendingUser.getStatus())) {
            throw new BadRequestException("Chỉ có thể gửi lại lời mời cho tài khoản đang ở trạng thái chờ kích hoạt (PENDING).");
        }

        Garage garage = existing.getGarage();
        syncExpiredPendingInvitations(garageId);
        // If previous invite had expired, re-verify seat availability before re-occupying a pending seat
        enforceStaffSeatAvailable(garage, pendingUser.getUserId());

        // Invalidate previous link(s)
        invalidatePendingInvitationsForUser(pendingUser.getUserId());

        String rawToken = TokenCodecUtil.generateRawUrlToken();
        LocalDateTime expiresAt = LocalDateTime.now(VN_ZONE).plusDays(INVITE_EXPIRY_DAYS);

        StaffInvitation fresh = new StaffInvitation();
        fresh.setGarage(garage);
        fresh.setUser(pendingUser);
        fresh.setInvitedBy(userRepository.findById(ownerPrincipal.getUserId()).orElse(null));
        fresh.setEmail(pendingUser.getEmail());
        fresh.setFullName(pendingUser.getFullName());
        fresh.setRoleCode(existing.getRoleCode());
        fresh.setWorkGroup(existing.getWorkGroup());
        fresh.setTokenHash(TokenCodecUtil.sha256Hex(rawToken));
        fresh.setStatus(StaffInvitation.STATUS_PENDING);
        fresh.setExpiresAt(expiresAt);
        StaffInvitation savedInvite = invitationRepository.save(fresh);

        String inviteLink = dispatchInvitationEmail(savedInvite, garage, ownerPrincipal.getFullName(),
                rawToken, frontendOrigin);

        UserDTO dto = UserDTO.fromEntity(pendingUser);
        dto.setInvitationId(savedInvite.getInvitationId());
        dto.setInvitationExpiresAt(savedInvite.getExpiresAt());
        dto.setInvitationExpired(false);

        return new InviteStaffResponse(
                true,
                "Đã gửi lại lời mời mới tới " + pendingUser.getEmail() + " (liên kết cũ đã bị vô hiệu).",
                dto,
                savedInvite.getInvitationId(),
                savedInvite.getExpiresAt(),
                exposeDevLink ? inviteLink : null
        );
    }

    @Override
    @Transactional
    public void cancelInvitation(Long invitationOrUserId) {
        UserPrincipal ownerPrincipal = requireGarageOwner();
        Integer garageId = ownerPrincipal.getGarageId();
        // Decision 4B: Cancelling pending invitations IS ALLOWED even when garage is in read-only mode!

        StaffInvitation existing = resolveGarageInvitation(invitationOrUserId, garageId);
        User pendingUser = existing.getUser();
        if (pendingUser != null && !"PENDING".equalsIgnoreCase(pendingUser.getStatus())) {
            throw new BadRequestException("Lời mời này đã được kích hoạt hoặc không còn ở trạng thái chờ.");
        }

        if (pendingUser != null) {
            invitationRepository.deleteByUser_UserId(pendingUser.getUserId());
            userRepository.delete(pendingUser);
        } else {
            existing.setStatus(StaffInvitation.STATUS_CANCELLED);
            existing.setCancelledAt(LocalDateTime.now(VN_ZONE));
            invitationRepository.save(existing);
        }
    }

    @Override
    @Transactional
    public InvitationValidationResponse validateInvitationToken(String rawToken) {
        StaffInvitation invitation = findValidPendingInvitation(rawToken);
        Garage garage = invitation.getGarage();
        return new InvitationValidationResponse(
                true,
                invitation.getEmail(),
                invitation.getFullName(),
                garage != null ? garage.getDisplayName() : "VIRTUAL TUNE",
                invitation.getRoleCode(),
                invitation.getWorkGroup(),
                invitation.getExpiresAt(),
                "Lời mời hợp lệ."
        );
    }

    @Override
    @Transactional
    public LoginResponse acceptInvitation(AcceptInvitationRequest request) {
        if (request == null || request.getToken() == null || request.getToken().isBlank()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_INVALID",
                    "Liên kết lời mời không hợp lệ hoặc bị thiếu.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 8) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 8 ký tự.");
        }

        StaffInvitation invitation = findValidPendingInvitation(request.getToken());
        User user = invitation.getUser();
        if (user == null) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_INVALID",
                    "Tài khoản nhân viên không còn tồn tại.");
        }

        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setStatus("ACTIVE");
        user.setEmailVerifiedAt(now);
        user.setLastLogin(now);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        invitation.setStatus(StaffInvitation.STATUS_ACCEPTED);
        invitation.setAcceptedAt(now);
        invitationRepository.save(invitation);

        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        UserDTO dto = UserDTO.fromEntity(user);
        if (gId != null) {
            dto.setSubscription(subscriptionService.getSubscriptionInfo(gId));
        }
        List<String> perms = new ArrayList<>();
        if (user.getRole() != null && user.getRole().getPermissions() != null) {
            user.getRole().getPermissions().forEach(p -> perms.add(p.getPermissionCode()));
        }
        String roleCode = user.getRole() != null ? user.getRole().getRoleCode() : "STAFF";
        String jwt = jwtUtil.generateToken(user.getUserId(), user.getUsername(), roleCode, gId, perms, user.getTokenVersion());
        return LoginResponse.success("Kích hoạt tài khoản nhân viên thành công!", jwt, dto);
    }

    @Override
    @Transactional
    public void syncExpiredPendingInvitations(Integer garageId) {
        if (garageId == null) return;
        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        List<StaffInvitation> invites = invitationRepository.findByGarage_GarageIdOrderByCreatedAtDesc(garageId);
        List<StaffInvitation> newlyExpired = new ArrayList<>();
        for (StaffInvitation inv : invites) {
            if (StaffInvitation.STATUS_PENDING.equalsIgnoreCase(inv.getStatus())
                    && inv.getExpiresAt() != null
                    && inv.getExpiresAt().isBefore(now)) {
                inv.setStatus(StaffInvitation.STATUS_EXPIRED);
                newlyExpired.add(inv);
            }
        }
        if (!newlyExpired.isEmpty()) {
            invitationRepository.saveAll(newlyExpired);
        }
    }

    @Override
    @Transactional
    public long countOccupiedStaffSeats(Integer garageId, Long excludeUserId) {
        if (garageId == null) return 0L;
        syncExpiredPendingInvitations(garageId);

        List<User> users = userRepository.findByGarage_GarageId(garageId);
        long count = 0L;
        for (User u : users) {
            if (excludeUserId != null && excludeUserId.equals(u.getUserId())) {
                continue;
            }
            String roleCode = u.getRole() != null ? u.getRole().getRoleCode() : "";
            if (!ASSIGNABLE_ROLES.contains(roleCode.toUpperCase(Locale.ROOT))) {
                continue;
            }
            if ("ACTIVE".equalsIgnoreCase(u.getStatus())) {
                count++;
            } else if ("PENDING".equalsIgnoreCase(u.getStatus()) && hasUnexpiredPendingInvite(u.getUserId())) {
                count++;
            }
        }
        return count;
    }

    @Override
    @Transactional
    public void enforceStaffSeatAvailable(Garage garage, Long excludeUserId) {
        if (garage == null) return;
        SubscriptionInfoDTO subInfo = subscriptionService.getSubscriptionInfo(garage.getGarageId());
        if (subInfo == null || subInfo.getMaxUsers() == null) {
            return;
        }
        long occupied = countOccupiedStaffSeats(garage.getGarageId(), excludeUserId);
        if (occupied >= subInfo.getMaxUsers()) {
            throw new ApiBusinessException(
                    HttpStatus.CONFLICT,
                    "SEAT_LIMIT_REACHED",
                    "Xưởng đã đạt hạn mức " + subInfo.getMaxUsers() + " ghế nhân viên của gói "
                            + subInfo.getPlanName() + ". Vui lòng nâng cấp gói hoặc khóa/hủy bớt tài khoản đang dùng."
            );
        }
    }

    @Override
    @Transactional(readOnly = true)
    public void enrichUserDtoWithInvitation(UserDTO dto) {
        if (dto == null || dto.getId() == null || !"PENDING".equalsIgnoreCase(dto.getStatus())) {
            return;
        }
        invitationRepository.findTopByUser_UserIdOrderByCreatedAtDesc(dto.getId()).ifPresent(inv -> {
            dto.setInvitationId(inv.getInvitationId());
            dto.setInvitationExpiresAt(inv.getExpiresAt());
            dto.setInvitationExpired(inv.isExpired());
        });
    }

    private boolean hasUnexpiredPendingInvite(Long userId) {
        Optional<StaffInvitation> latest = invitationRepository.findTopByUser_UserIdOrderByCreatedAtDesc(userId);
        if (latest.isEmpty()) return false;
        StaffInvitation inv = latest.get();
        return StaffInvitation.STATUS_PENDING.equalsIgnoreCase(inv.getStatus()) && !inv.isExpired();
    }

    private StaffInvitation findValidPendingInvitation(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_INVALID",
                    "Liên kết lời mời không hợp lệ hoặc bị thiếu.");
        }
        String hash = TokenCodecUtil.sha256Hex(rawToken.trim());
        StaffInvitation inv = invitationRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_INVALID",
                        "Liên kết lời mời không hợp lệ, đã bị hủy hoặc đã được sử dụng."));

        if (StaffInvitation.STATUS_CANCELLED.equalsIgnoreCase(inv.getStatus())) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_CANCELLED",
                    "Lời mời này đã bị hủy hoặc đã được thay thế bằng liên kết mới.");
        }
        if (StaffInvitation.STATUS_ACCEPTED.equalsIgnoreCase(inv.getStatus())) {
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_USED",
                    "Lời mời này đã được sử dụng trước đó. Vui lòng đăng nhập.");
        }
        if (inv.isExpired()) {
            if (!StaffInvitation.STATUS_EXPIRED.equalsIgnoreCase(inv.getStatus())) {
                inv.setStatus(StaffInvitation.STATUS_EXPIRED);
                invitationRepository.save(inv);
            }
            throw new ApiBusinessException(HttpStatus.BAD_REQUEST, "INVITATION_EXPIRED",
                    "Lời mời đã hết hạn sau 7 ngày. Vui lòng liên hệ chủ xưởng để gửi lại lời mời mới.");
        }
        return inv;
    }

    private StaffInvitation resolveGarageInvitation(Long invitationOrUserId, Integer garageId) {
        Optional<StaffInvitation> byInviteId = invitationRepository.findById(invitationOrUserId);
        StaffInvitation inv = byInviteId.orElseGet(() ->
                invitationRepository.findTopByUser_UserIdOrderByCreatedAtDesc(invitationOrUserId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lời mời nhân viên.")));

        if (inv.getGarage() == null || !garageId.equals(inv.getGarage().getGarageId())) {
            throw new ForbiddenException("Không thể thao tác trên lời mời thuộc xưởng khác.");
        }
        return inv;
    }

    private void invalidatePendingInvitationsForUser(Long userId) {
        List<StaffInvitation> pending = invitationRepository.findByUser_UserIdAndStatus(
                userId, StaffInvitation.STATUS_PENDING);
        if (!pending.isEmpty()) {
            LocalDateTime now = LocalDateTime.now(VN_ZONE);
            for (StaffInvitation p : pending) {
                p.setStatus(StaffInvitation.STATUS_CANCELLED);
                p.setCancelledAt(now);
            }
            invitationRepository.saveAll(pending);
        }
    }

    private String dispatchInvitationEmail(StaffInvitation inv, Garage garage, String inviterName,
                                           String rawToken, String frontendOrigin) {
        String baseUrl = TokenCodecUtil.resolveSafeFrontendOrigin(frontendOrigin, defaultFrontendBaseUrl, exposeDevLink);
        String inviteLink = baseUrl + "/accept-invite?token=" + rawToken;
        String roleLabel = "LEAD_TECHNICIAN".equalsIgnoreCase(inv.getRoleCode()) ? "Kỹ thuật trưởng" : "Nhân viên";
        String workGroupLabel = "SALES".equalsIgnoreCase(inv.getWorkGroup()) ? "Tư vấn" : "Kỹ thuật";
        emailNotificationService.sendStaffInvitationEmail(
                inv.getEmail(), inv.getFullName(), garage.getDisplayName(), inviterName,
                roleLabel, workGroupLabel, inviteLink, INVITE_EXPIRY_DAYS
        );
        return inviteLink;
    }

    private void validateInviteInput(InviteStaffRequest req) {
        if (req == null || isBlank(req.getFullName()) || isBlank(req.getEmail())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ họ tên và email nhân viên.");
        }
        String email = req.getEmail().trim();
        if (!isValidEmail(email)) {
            throw new BadRequestException("Địa chỉ email nhân viên không đúng định dạng.");
        }
        String role = req.getRole() != null ? req.getRole().trim().toUpperCase(Locale.ROOT) : "";
        if (!ASSIGNABLE_ROLES.contains(role)) {
            throw new BadRequestException("Vai trò chỉ được chọn STAFF hoặc LEAD_TECHNICIAN.");
        }
        if (req.getWorkGroup() != null && !req.getWorkGroup().isBlank()) {
            String wg = req.getWorkGroup().trim().toUpperCase(Locale.ROOT);
            if (!WORK_GROUPS.contains(wg)) {
                throw new BadRequestException("Nhóm công việc chỉ nhận giá trị SALES (Tư vấn) hoặc TECHNICIAN (Kỹ thuật).");
            }
        } else if ("STAFF".equals(role)) {
            throw new BadRequestException("Vui lòng chọn nhóm công việc (Tư vấn hoặc Kỹ thuật) cho nhân viên.");
        }
    }

    private String normalizeWorkGroup(String workGroup, String roleCode) {
        if (workGroup == null || workGroup.isBlank()) {
            return "LEAD_TECHNICIAN".equalsIgnoreCase(roleCode) ? "TECHNICIAN" : "SALES";
        }
        return workGroup.trim().toUpperCase(Locale.ROOT);
    }

    private UserPrincipal requireGarageOwner() {
        UserPrincipal currentUser = SecurityUtils.getCurrentUser();
        if (currentUser == null) {
            throw new UnauthorizedException("Vui lòng đăng nhập để tiếp tục.");
        }
        if (!"GARAGE_OWNER".equalsIgnoreCase(currentUser.getRole()) || currentUser.getGarageId() == null) {
            throw new ForbiddenException("Chỉ chủ xưởng mới có quyền quản lý lời mời nhân viên.");
        }
        return currentUser;
    }

    private void requireGarageWritable(Integer garageId) {
        if (subscriptionService.isGarageReadOnly(garageId)) {
            throw new SubscriptionReadOnlyException("SUBSCRIPTION_READ_ONLY", READ_ONLY_MSG);
        }
    }

    private String generateUniqueUsernameFromEmail(String email) {
        String localPart = email.substring(0, email.indexOf('@'))
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._]", "");
        String base = localPart.length() >= 3 ? localPart : "staff_" + localPart;
        if (base.length() > 38) {
            base = base.substring(0, 38);
        }
        if (!userRepository.existsByUsernameIgnoreCase(base)) {
            return base;
        }
        for (int i = 1; i < 1000; i++) {
            String candidate = base + "_" + (100 + secureRandom.nextInt(900));
            if (!userRepository.existsByUsernameIgnoreCase(candidate)) {
                return candidate;
            }
        }
        return base + "_" + (System.currentTimeMillis() % 10000);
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
