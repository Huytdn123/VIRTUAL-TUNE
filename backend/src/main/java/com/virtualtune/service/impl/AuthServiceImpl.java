package com.virtualtune.service.impl;

import com.virtualtune.dto.*;
import com.virtualtune.exception.*;
import com.virtualtune.model.*;
import com.virtualtune.repository.*;
import com.virtualtune.security.JwtUtil;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_GARAGE_OWNER = "GARAGE_OWNER";
    private static final String ROLE_LEAD_TECHNICIAN = "LEAD_TECHNICIAN";
    private static final String ROLE_STAFF = "STAFF";

    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_LOCKED = "LOCKED";
    private static final String STATUS_ARCHIVED = "ARCHIVED";

    private static final String GENERIC_LOGIN_ERR = "Email hoặc mật khẩu không đúng";
    private static final String LOCKED_ACCOUNT_ERR = "Tài khoản đã bị khóa, vui lòng liên hệ chủ xưởng";
    private static final String READ_ONLY_MSG = "Xưởng đang ở chế độ chỉ xem. Gia hạn gói để mở lại.";
    private static final String ERR_AUTH_REQUIRED = "Vui lòng đăng nhập để tiếp tục.";
    private static final String ERR_USER_NOT_FOUND_PREFIX = "Không tìm thấy người dùng ID: ";
    private static final String DEFAULT_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";
    private static final String DUMMY_BCRYPT_HASH = "$2a$10$EblZqNptyYvcLm/VwDCVAuBjzZOI7khzdyGPBr08PpIi0na624b8.";
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private static final int MAX_FAILED_LOGIN_ATTEMPTS = 5;
    private static final long TEMP_LOCKOUT_SECONDS = 60L;
    private static final int VERIFICATION_EXPIRY_HOURS = 24;

    private static final Set<String> ASSIGNABLE_STAFF_ROLES = Set.of(ROLE_STAFF, ROLE_LEAD_TECHNICIAN);
    private static final Set<String> WORK_GROUPS = Set.of("SALES", "TECHNICIAN");
    private static final Set<String> OPEN_WO_STATUSES = Set.of("PENDING", "IN_PROGRESS");
    private static final Set<String> OPEN_LEAD_STATUSES = Set.of("NEW", "CONSULTING", "QUOTED");
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final GarageRepository garageRepository;
    private final QuotationRepository quotationRepository;
    private final WorkOrderRepository workOrderRepository;
    private final CarBuildRepository carBuildRepository;
    private final CrmLeadRepository crmLeadRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final StaffInvitationRepository staffInvitationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final SubscriptionService subscriptionService;
    private final PasswordResetService passwordResetService;
    private final EmailVerificationService emailVerificationService;
    private final StaffInvitationService staffInvitationService;
    private final RateLimitService rateLimitService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           GarageRepository garageRepository,
                           QuotationRepository quotationRepository,
                           WorkOrderRepository workOrderRepository,
                           CarBuildRepository carBuildRepository,
                           CrmLeadRepository crmLeadRepository,
                           EmailVerificationTokenRepository emailVerificationTokenRepository,
                           StaffInvitationRepository staffInvitationRepository,
                           PasswordEncoder passwordEncoder,
                           JwtUtil jwtUtil,
                           SubscriptionService subscriptionService,
                           PasswordResetService passwordResetService,
                           EmailVerificationService emailVerificationService,
                           StaffInvitationService staffInvitationService,
                           RateLimitService rateLimitService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.garageRepository = garageRepository;
        this.quotationRepository = quotationRepository;
        this.workOrderRepository = workOrderRepository;
        this.carBuildRepository = carBuildRepository;
        this.crmLeadRepository = crmLeadRepository;
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
        this.staffInvitationRepository = staffInvitationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.subscriptionService = subscriptionService;
        this.passwordResetService = passwordResetService;
        this.emailVerificationService = emailVerificationService;
        this.staffInvitationService = staffInvitationService;
        this.rateLimitService = rateLimitService;
    }

    @Override
    @Transactional(noRollbackFor = {ApiBusinessException.class, UnauthorizedException.class, ForbiddenException.class})
    public LoginResponse login(LoginRequest request) {
        return login(request, "local");
    }

    @Override
    @Transactional(noRollbackFor = {ApiBusinessException.class, UnauthorizedException.class, ForbiddenException.class})
    public LoginResponse login(LoginRequest request, String clientIp) {
        if (request == null || isBlank(request.getUsername()) || request.getPassword() == null || request.getPassword().isEmpty()) {
            throw new BadRequestException("Vui lòng nhập email/tên đăng nhập và mật khẩu.");
        }

        rateLimitService.checkSlidingWindow("login-ip:" + clientIp, 40, 300,
                "Quá nhiều lần thử đăng nhập từ địa chỉ mạng này. Vui lòng thử lại sau ít phút.");

        String identifier = request.getUsername().trim();
        Optional<User> userOpt = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmailIgnoreCase(identifier));

        if (userOpt.isEmpty()) {
            passwordEncoder.matches(request.getPassword(), DUMMY_BCRYPT_HASH);
            throw ApiBusinessException.loginAttemptFailed("INVALID_CREDENTIALS", GENERIC_LOGIN_ERR, 1, null);
        }

        User user = userOpt.get();
        LocalDateTime now = LocalDateTime.now(VN_ZONE);

        // Temporary lockout check (NFR-03)
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            long retrySec = Math.max(1L, Duration.between(now, user.getLockedUntil()).getSeconds() + 1L);
            int attempts = user.getFailedLoginAttempts() != null ? user.getFailedLoginAttempts() : MAX_FAILED_LOGIN_ATTEMPTS;
            throw ApiBusinessException.loginAttemptFailed(
                    "ACCOUNT_TEMP_LOCKED",
                    "Tài khoản tạm khóa do nhập sai nhiều lần. Vui lòng thử lại sau " + retrySec + " giây.",
                    attempts,
                    retrySec
            );
        }

        // Unverified account check (Decision 1D & Requirement B: do NOT show wrong-password error; redirect to /verify-email)
        if (STATUS_PENDING.equalsIgnoreCase(user.getStatus())) {
            throw ApiBusinessException.withEmail(
                    HttpStatus.FORBIDDEN,
                    "INVITATION_PENDING",
                    "Tài khoản chưa kích hoạt. Vui lòng mở liên kết lời mời trong email để tự đặt mật khẩu.",
                    user.getEmail()
            );
        }
        if (!user.isEmailVerified()) {
            throw ApiBusinessException.withEmail(
                    HttpStatus.FORBIDDEN,
                    "EMAIL_NOT_VERIFIED",
                    "Email chưa được xác minh. Vui lòng kiểm tra hộp thư để xác minh tài khoản.",
                    user.getEmail()
            );
        }

        // Locked or Archived check (Requirement C)
        if (STATUS_LOCKED.equalsIgnoreCase(user.getStatus()) || STATUS_ARCHIVED.equalsIgnoreCase(user.getStatus())) {
            throw new ApiBusinessException(HttpStatus.FORBIDDEN, "ACCOUNT_LOCKED", LOCKED_ACCOUNT_ERR);
        }

        // Password verification
        if (!verifyOrMigratePasswordBoolean(user, request.getPassword())) {
            int attempts = (user.getFailedLoginAttempts() != null ? user.getFailedLoginAttempts() : 0) + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
                user.setLockedUntil(now.plusSeconds(TEMP_LOCKOUT_SECONDS));
                userRepository.save(user);
                throw ApiBusinessException.loginAttemptFailed(
                        "ACCOUNT_TEMP_LOCKED",
                        "Đăng nhập sai quá " + MAX_FAILED_LOGIN_ATTEMPTS + " lần. Tài khoản tạm khóa trong "
                                + TEMP_LOCKOUT_SECONDS + " giây.",
                        attempts,
                        TEMP_LOCKOUT_SECONDS
                );
            }
            userRepository.save(user);
            throw ApiBusinessException.loginAttemptFailed("INVALID_CREDENTIALS", GENERIC_LOGIN_ERR, attempts, null);
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLogin(now);
        userRepository.save(user);

        return issueAuthenticatedResponse("Đăng nhập thành công", user);
    }

    @Override
    @Transactional
    public RegisterGarageResponse registerGarage(RegisterGarageRequest request) {
        validateGarageRegistration(request);

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        Optional<User> existingOpt = userRepository.findByEmailIgnoreCase(email);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            if (existing.isEmailVerified()) {
                throw ApiBusinessException.withEmail(
                        HttpStatus.CONFLICT,
                        "EMAIL_ALREADY_VERIFIED",
                        "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng tính năng Quên mật khẩu.",
                        email
                );
            }
            // Registered but not verified: do NOT create a second garage
            throw ApiBusinessException.withEmail(
                    HttpStatus.CONFLICT,
                    "EMAIL_UNVERIFIED_EXISTS",
                    "Email này đã đăng ký nhưng chưa xác minh. Bạn có thể yêu cầu gửi lại liên kết xác minh.",
                    email
            );
        }

        Garage garage = new Garage(
                generateUniqueGarageCode(),
                request.getGarageName().trim(),
                "",
                "Hà Nội",
                request.getPhone().trim(),
                email
        );
        garage.setTotalBays(6);
        garage.setActiveBays(0);
        garage.setMonthlyRevenueVnd(0L);
        garage.setStatus(STATUS_ACTIVE);
        garage.setReferralCode(generateUniqueReferralCode());
        Garage savedGarage = garageRepository.save(garage);

        // Decision 1D: Do NOT create TRIAL subscription yet; 14-day trial starts upon email verification!

        Role ownerRole = roleRepository.findByRoleCode(ROLE_GARAGE_OWNER)
                .orElseThrow(() -> new ResourceNotFoundException("Vai trò GARAGE_OWNER chưa được khởi tạo."));

        User owner = new User();
        owner.setUsername(generateUniqueUsernameFromEmail(email));
        owner.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        owner.setFullName(request.getOwnerFullName().trim());
        owner.setEmail(email);
        owner.setPhone(request.getPhone().trim());
        owner.setRole(ownerRole);
        owner.setGarage(savedGarage);
        owner.setAvatarUrl(DEFAULT_AVATAR);
        owner.setStatus(STATUS_ACTIVE);
        owner.setEmailVerifiedAt(null);
        owner.setTokenVersion(0);
        owner.setFailedLoginAttempts(0);

        User savedOwner = userRepository.save(owner);
        String devVerifyLink = emailVerificationService.createAndSendVerificationToken(
                savedOwner, request.getFrontendOrigin());

        return new RegisterGarageResponse(
                true,
                true,
                "Đăng ký xưởng thành công! Vui lòng kiểm tra email để xác minh và bắt đầu 14 ngày dùng thử.",
                email,
                savedGarage.getGarageName(),
                VERIFICATION_EXPIRY_HOURS,
                devVerifyLink
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CheckEmailResponse checkEmailStatus(String email, String clientIp) {
        rateLimitService.checkSlidingWindow("check-email-ip:" + clientIp, 30, 60,
                "Quá nhiều yêu cầu kiểm tra email. Vui lòng thử lại sau ít giây.");
        if (isBlank(email)) {
            return new CheckEmailResponse(false, null);
        }
        return userRepository.findByEmailIgnoreCase(email.trim())
                .map(u -> new CheckEmailResponse(true, u.isEmailVerified()))
                .orElseGet(() -> new CheckEmailResponse(false, null));
    }

    @Override
    @Transactional(readOnly = true)
    public UserDTO getMe() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) {
            throw new UnauthorizedException(ERR_AUTH_REQUIRED);
        }

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản."));

        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        return buildUserDtoWithSubscription(user, gId);
    }

    @Override
    @Transactional
    public List<UserDTO> getAllUsers(Integer filterGarageId) {
        UserPrincipal currentUser = requireAuthenticatedUser();
        String role = currentUser.getRole();

        if (ROLE_ADMIN.equalsIgnoreCase(role)) {
            if (filterGarageId != null) {
                staffInvitationService.syncExpiredPendingInvitations(filterGarageId);
                return userRepository.findByGarage_GarageId(filterGarageId).stream()
                        .map(this::toEnrichedTeamUserDto)
                        .toList();
            }
            return userRepository.findAll().stream()
                    .map(this::toEnrichedTeamUserDto)
                    .toList();
        }

        if (ROLE_GARAGE_OWNER.equalsIgnoreCase(role)) {
            Integer garageId = currentUser.getGarageId();
            if (garageId == null) {
                return List.of();
            }
            staffInvitationService.syncExpiredPendingInvitations(garageId);
            return userRepository.findByGarage_GarageId(garageId).stream()
                    .filter(u -> u.getRole() == null || !ROLE_ADMIN.equalsIgnoreCase(u.getRole().getRoleCode()))
                    .map(this::toEnrichedTeamUserDto)
                    .toList();
        }

        throw new ForbiddenException("Bạn không có quyền xem danh sách nhân sự của xưởng.");
    }

    @Override
    @Transactional
    public UserDTO updateUserRole(Long userId, UpdateRoleRequest request) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới có quyền thay đổi vai trò nhân viên.");
        // Decision 4B: Changing roles is NOT allowed in read-only mode
        requireGarageWritable(currentUser.getGarageId());

        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Chủ xưởng không thể tự thay đổi vai trò của chính mình.");
        }

        String requestedRole = (request != null && request.getRole() != null)
                ? request.getRole().trim().toUpperCase(Locale.ROOT)
                : "";
        validateAssignableStaffRole(requestedRole);

        User targetUser = findManagedStaffUser(userId, currentUser, "chỉnh sửa vai trò");
        if (STATUS_ARCHIVED.equalsIgnoreCase(targetUser.getStatus())) {
            throw new BadRequestException("Không thể thay đổi vai trò của nhân viên đã lưu trữ (ARCHIVED).");
        }

        Role newRole = roleRepository.findByRoleCode(requestedRole)
                .orElseThrow(() -> new ResourceNotFoundException("Vai trò không tồn tại: " + requestedRole));
        targetUser.setRole(newRole);

        if (request.getWorkGroup() != null && !request.getWorkGroup().isBlank()) {
            String wg = request.getWorkGroup().trim().toUpperCase(Locale.ROOT);
            if (!WORK_GROUPS.contains(wg)) {
                throw new BadRequestException("Nhóm công việc chỉ nhận SALES (Tư vấn) hoặc TECHNICIAN (Kỹ thuật).");
            }
            targetUser.setWorkGroup(wg);
        } else if (ROLE_LEAD_TECHNICIAN.equalsIgnoreCase(requestedRole) && targetUser.getWorkGroup() == null) {
            targetUser.setWorkGroup("TECHNICIAN");
        }

        return toEnrichedTeamUserDto(userRepository.save(targetUser));
    }

    @Override
    @Transactional
    public UserDTO updateUserStatus(Long userId, UpdateUserStatusRequest request) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới có quyền khóa hoặc mở khóa nhân viên.");
        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Chủ xưởng không thể tự khóa tài khoản của chính mình.");
        }

        String targetStatus = (request != null && request.getStatus() != null)
                ? request.getStatus().trim().toUpperCase(Locale.ROOT)
                : "";
        if (!STATUS_ACTIVE.equals(targetStatus) && !STATUS_LOCKED.equals(targetStatus)) {
            throw new BadRequestException("Trạng thái không hợp lệ. Chỉ chấp nhận ACTIVE hoặc LOCKED.");
        }

        User targetUser = findManagedStaffUser(userId, currentUser, "khóa/mở khóa");
        if (STATUS_ARCHIVED.equalsIgnoreCase(targetUser.getStatus())) {
            throw new BadRequestException("Tài khoản đã được lưu trữ (ARCHIVED), không thể khóa hoặc mở khóa lại.");
        }
        if (STATUS_PENDING.equalsIgnoreCase(targetUser.getStatus())) {
            throw new BadRequestException("Tài khoản đang chờ nhận lời mời (PENDING). Vui lòng gửi lại hoặc hủy lời mời.");
        }

        Integer garageId = currentUser.getGarageId();
        Garage garage = garageRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy xưởng."));

        if (STATUS_ACTIVE.equals(targetStatus)) {
            // Unlocking: blocked in read-only mode (4B) and must check seat limit (2B)
            requireGarageWritable(garageId);
            staffInvitationService.enforceStaffSeatAvailable(garage, targetUser.getUserId());
            targetUser.setStatus(STATUS_ACTIVE);
            targetUser.setFailedLoginAttempts(0);
            targetUser.setLockedUntil(null);
        } else {
            // Locking: allowed in read-only mode (4B), checks handover (AUTH-08), invalidates sessions (AUTH-09)
            executeHandoverIfRequired(targetUser, garageId,
                    request.getHandoverRecipientUserId(), request.getConfirmHandover());
            targetUser.setStatus(STATUS_LOCKED);
            targetUser.incrementTokenVersion();
        }

        return toEnrichedTeamUserDto(userRepository.save(targetUser));
    }

    @Override
    @Transactional(readOnly = true)
    public StaffHandoverSummaryDTO getStaffHandoverSummary(Long userId) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới được xem thông tin bàn giao nhân sự.");
        User targetUser = findManagedStaffUser(userId, currentUser, "bàn giao");
        Integer garageId = currentUser.getGarageId();

        long openLeads = crmLeadRepository.countByGarage_GarageIdAndAssignedStaff_UserIdAndStatusIn(
                garageId, targetUser.getUserId(), OPEN_LEAD_STATUSES);
        long openWos = workOrderRepository.countByGarage_GarageIdAndTechnician_UserIdAndStatusIn(
                garageId, targetUser.getUserId(), OPEN_WO_STATUSES);
        boolean hasRelated = hasAnyRelatedData(targetUser.getUserId());

        List<StaffHandoverSummaryDTO.RecipientOption> recipients = userRepository.findByGarage_GarageId(garageId)
                .stream()
                .filter(u -> !u.getUserId().equals(targetUser.getUserId()))
                .filter(u -> STATUS_ACTIVE.equalsIgnoreCase(u.getStatus()))
                .filter(u -> u.getRole() == null || !ROLE_ADMIN.equalsIgnoreCase(u.getRole().getRoleCode()))
                .map(u -> new StaffHandoverSummaryDTO.RecipientOption(
                        u.getUserId(),
                        u.getFullName(),
                        u.getRole() != null ? u.getRole().getRoleCode() : ROLE_STAFF,
                        u.getWorkGroup()
                ))
                .toList();

        return new StaffHandoverSummaryDTO(
                targetUser.getUserId(),
                targetUser.getFullName(),
                openLeads,
                openWos,
                hasRelated,
                recipients
        );
    }

    @Override
    @Transactional
    public Map<String, Object> archiveOrDeleteUser(Long userId, ArchiveOrDeleteStaffRequest request) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới có quyền xóa hoặc lưu trữ nhân viên.");
        // Decision 4B: Archiving/cancelling IS allowed even in read-only mode
        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Chủ xưởng không thể tự xóa hoặc lưu trữ tài khoản của chính mình.");
        }

        User targetUser = findManagedStaffUser(userId, currentUser, "xóa/lưu trữ");
        Integer garageId = currentUser.getGarageId();

        if (STATUS_PENDING.equalsIgnoreCase(targetUser.getStatus())) {
            staffInvitationService.cancelInvitation(targetUser.getUserId());
            return Map.of(
                    "success", true,
                    "action", "CANCELLED",
                    "message", "Đã hủy lời mời và giải phóng ghế nhân viên."
            );
        }

        boolean hadRelatedDataBeforeHandover = hasAnyRelatedData(targetUser.getUserId());

        Long recipientId = request != null ? request.getHandoverRecipientUserId() : null;
        Boolean confirm = request != null ? request.getConfirmHandover() : null;
        executeHandoverIfRequired(targetUser, garageId, recipientId, confirm);

        if (hadRelatedDataBeforeHandover || hasAnyRelatedData(targetUser.getUserId())) {
            targetUser.setStatus(STATUS_ARCHIVED);
            targetUser.incrementTokenVersion();
            User saved = userRepository.save(targetUser);
            return Map.of(
                    "success", true,
                    "action", "ARCHIVED",
                    "user", toEnrichedTeamUserDto(saved),
                    "message", "Nhân viên đã có dữ liệu liên quan nên được chuyển sang trạng thái Lưu trữ (ARCHIVED)."
            );
        }

        passwordResetService.deleteTokensForUser(targetUser.getUserId());
        emailVerificationTokenRepository.deleteByUser_UserId(targetUser.getUserId());
        staffInvitationRepository.deleteByUser_UserId(targetUser.getUserId());
        userRepository.delete(targetUser);
        userRepository.flush();

        return Map.of(
                "success", true,
                "action", "DELETED",
                "message", "Đã xóa vĩnh viễn tài khoản nhân viên (chưa phát sinh dữ liệu liên quan)."
        );
    }

    private void executeHandoverIfRequired(User targetUser, Integer garageId,
                                           Long recipientUserId, Boolean confirmHandover) {
        List<CrmLead> openLeads = crmLeadRepository.findByGarage_GarageIdAndAssignedStaff_UserIdAndStatusIn(
                garageId, targetUser.getUserId(), OPEN_LEAD_STATUSES);
        List<WorkOrder> openWorkOrders = workOrderRepository.findByGarage_GarageIdAndTechnician_UserIdAndStatusIn(
                garageId, targetUser.getUserId(), OPEN_WO_STATUSES);

        if (openLeads.isEmpty() && openWorkOrders.isEmpty()) {
            return;
        }

        if (recipientUserId == null || !Boolean.TRUE.equals(confirmHandover)) {
            throw new ApiBusinessException(
                    HttpStatus.CONFLICT,
                    "HANDOVER_REQUIRED",
                    "Nhân viên đang phụ trách " + openLeads.size() + " lead và "
                            + openWorkOrders.size() + " lệnh thi công. Vui lòng chọn người nhận bàn giao và xác nhận."
            );
        }

        if (recipientUserId.equals(targetUser.getUserId())) {
            throw new BadRequestException("Người nhận bàn giao phải khác với nhân viên đang bị khóa/lưu trữ.");
        }

        User recipient = userRepository.findById(recipientUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người nhận bàn giao."));
        if (recipient.getGarage() == null || !garageId.equals(recipient.getGarage().getGarageId())
                || !STATUS_ACTIVE.equalsIgnoreCase(recipient.getStatus())) {
            throw new BadRequestException("Người nhận bàn giao phải là tài khoản đang hoạt động trong cùng xưởng.");
        }

        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        for (CrmLead lead : openLeads) {
            lead.setAssignedStaff(recipient);
            lead.setUpdatedAt(now);
        }
        if (!openLeads.isEmpty()) {
            crmLeadRepository.saveAll(openLeads);
        }

        for (WorkOrder wo : openWorkOrders) {
            wo.setTechnician(recipient);
            wo.setUpdatedAt(now);
        }
        if (!openWorkOrders.isEmpty()) {
            workOrderRepository.saveAll(openWorkOrders);
        }
    }

    private boolean hasAnyRelatedData(Long userId) {
        return quotationRepository.existsByCustomer_UserId(userId)
                || workOrderRepository.existsByTechnician_UserIdOrCustomer_UserId(userId, userId)
                || carBuildRepository.existsByUser_UserId(userId)
                || crmLeadRepository.existsByAssignedStaff_UserId(userId);
    }

    private UserDTO toEnrichedTeamUserDto(User user) {
        UserDTO dto = UserDTO.fromEntity(user);
        staffInvitationService.enrichUserDtoWithInvitation(dto);
        return dto;
    }

    private LoginResponse issueAuthenticatedResponse(String message, User user) {
        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        UserDTO userDTO = buildUserDtoWithSubscription(user, gId);
        List<String> permissions = extractPermissionCodes(user);
        String roleCode = user.getRole() != null ? user.getRole().getRoleCode() : "GUEST";
        String token = jwtUtil.generateToken(
                user.getUserId(), user.getUsername(), roleCode, gId, permissions, user.getTokenVersion());
        return LoginResponse.success(message, token, userDTO);
    }

    private void validateGarageRegistration(RegisterGarageRequest req) {
        if (req == null) {
            throw new BadRequestException("Thông tin đăng ký xưởng không được để trống.");
        }
        if (isBlank(req.getGarageName()) || isBlank(req.getOwnerFullName()) || isBlank(req.getPhone())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ Tên xưởng, Chủ xưởng và Số điện thoại.");
        }
        if (req.getAcceptedTerms() != null && !req.getAcceptedTerms()) {
            throw new BadRequestException("Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân.");
        }
        String normalizedPhone = req.getPhone().replaceAll("[\\s.-]", "");
        if (!isValidVnPhone(normalizedPhone)) {
            throw new BadRequestException("Số điện thoại không hợp lệ (VD: 0901234567 hoặc +84901234567).");
        }
        if (isBlank(req.getEmail()) || isInvalidEmail(req.getEmail().trim())) {
            throw new BadRequestException("Địa chỉ email không hợp lệ.");
        }
        if (req.getPassword() == null || req.getPassword().length() < 8) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 8 ký tự.");
        }
    }

    private boolean isInvalidEmail(String email) {
        if (email == null || email.isEmpty() || email.contains(" ")) {
            return true;
        }
        int atIdx = email.indexOf('@');
        if (atIdx <= 0 || atIdx != email.lastIndexOf('@')) {
            return true;
        }
        String domain = email.substring(atIdx + 1);
        int dotIdx = domain.lastIndexOf('.');
        return dotIdx <= 0 || dotIdx >= domain.length() - 1;
    }

    private boolean isValidVnPhone(String phone) {
        if (phone == null) return false;
        String digits = phone.startsWith("+84")
                ? phone.substring(3)
                : (phone.startsWith("0") ? phone.substring(1) : null);
        if (digits == null || digits.length() < 8 || digits.length() > 10) {
            return false;
        }
        for (int i = 0; i < digits.length(); i++) {
            if (!Character.isDigit(digits.charAt(i))) {
                return false;
            }
        }
        return true;
    }

    private void validateAssignableStaffRole(String roleCode) {
        if (!ASSIGNABLE_STAFF_ROLES.contains(roleCode)) {
            throw new BadRequestException("Vai trò nhân viên chỉ được chọn STAFF hoặc LEAD_TECHNICIAN.");
        }
    }

    private void requireGarageWritable(Integer garageId) {
        if (subscriptionService.isGarageReadOnly(garageId)) {
            throw new SubscriptionReadOnlyException("SUBSCRIPTION_READ_ONLY", READ_ONLY_MSG);
        }
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }

    private String generateUniqueUsernameFromEmail(String email) {
        String localPart = email.substring(0, email.indexOf('@'))
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._]", "");
        String base = localPart.length() >= 3 ? localPart : "owner_" + localPart;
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

    private String generateUniqueGarageCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = "GARAGE-HN-" + randomCode(4);
            if (!garageRepository.existsByGarageCode(candidate)) {
                return candidate;
            }
        }
        return "GARAGE-" + (System.currentTimeMillis() % 1000000);
    }

    private String generateUniqueReferralCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = "VT-" + randomCode(6);
            if (!garageRepository.existsByReferralCode(candidate)) {
                return candidate;
            }
        }
        return "VT-" + (System.currentTimeMillis() % 1000000);
    }

    private String randomCode(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(CODE_CHARS.charAt(secureRandom.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }

    private boolean verifyOrMigratePasswordBoolean(User user, String rawPassword) {
        boolean matches = passwordEncoder.matches(rawPassword, user.getPasswordHash());
        if (!matches && rawPassword.equals(user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            matches = true;
        }
        return matches;
    }

    private UserDTO buildUserDtoWithSubscription(User user, Integer garageId) {
        UserDTO dto = UserDTO.fromEntity(user);
        if (garageId != null) {
            SubscriptionInfoDTO subInfo = subscriptionService.getSubscriptionInfo(garageId);
            dto.setSubscription(subInfo);
            dto.setGarage(GarageBrandingDTO.fromEntity(user.getGarage(), subInfo));
        }
        return dto;
    }

    private List<String> extractPermissionCodes(User user) {
        List<String> permissions = new ArrayList<>();
        if (user.getRole() != null && user.getRole().getPermissions() != null) {
            user.getRole().getPermissions().forEach(p -> permissions.add(p.getPermissionCode()));
        }
        return permissions;
    }

    private UserPrincipal requireAuthenticatedUser() {
        UserPrincipal currentUser = SecurityUtils.getCurrentUser();
        if (currentUser == null) {
            throw new UnauthorizedException(ERR_AUTH_REQUIRED);
        }
        return currentUser;
    }

    private UserPrincipal requireGarageOwner(String deniedMessage) {
        UserPrincipal currentUser = requireAuthenticatedUser();
        if (!ROLE_GARAGE_OWNER.equalsIgnoreCase(currentUser.getRole()) || currentUser.getGarageId() == null) {
            throw new ForbiddenException(deniedMessage);
        }
        return currentUser;
    }

    private User findManagedStaffUser(Long userId, UserPrincipal owner, String action) {
        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(ERR_USER_NOT_FOUND_PREFIX + userId));

        if (targetUser.getGarage() == null
                || !targetUser.getGarage().getGarageId().equals(owner.getGarageId())) {
            throw new ForbiddenException("Không thể " + action + " tài khoản thuộc xưởng khác.");
        }
        String targetRole = targetUser.getRole() != null ? targetUser.getRole().getRoleCode() : "";
        if (ROLE_ADMIN.equalsIgnoreCase(targetRole) || ROLE_GARAGE_OWNER.equalsIgnoreCase(targetRole)) {
            throw new ForbiddenException("Không thể " + action + " tài khoản Chủ xưởng hoặc Quản trị viên.");
        }
        return targetUser;
    }
}
