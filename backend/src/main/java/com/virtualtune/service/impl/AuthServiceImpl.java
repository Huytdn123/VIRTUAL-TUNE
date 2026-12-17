package com.virtualtune.service.impl;

import com.virtualtune.dto.*;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ConflictException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.exception.UnauthorizedException;
import com.virtualtune.model.Garage;
import com.virtualtune.model.Role;
import com.virtualtune.model.User;
import com.virtualtune.repository.GarageRepository;
import com.virtualtune.repository.RoleRepository;
import com.virtualtune.repository.UserRepository;
import com.virtualtune.security.JwtUtil;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.AuthService;
import com.virtualtune.service.PasswordResetService;
import com.virtualtune.service.SubscriptionService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_GARAGE_OWNER = "GARAGE_OWNER";
    private static final String ROLE_LEAD_TECHNICIAN = "LEAD_TECHNICIAN";
    private static final String ROLE_STAFF = "STAFF";
    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_LOCKED = "LOCKED";
    private static final String ERR_AUTH_REQUIRED = "Full authentication is required";
    private static final String ERR_USER_NOT_FOUND_PREFIX = "User not found with id: ";
    private static final String DEFAULT_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final Set<String> ASSIGNABLE_STAFF_ROLES = Set.of(ROLE_STAFF, ROLE_LEAD_TECHNICIAN);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final GarageRepository garageRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final SubscriptionService subscriptionService;
    private final PasswordResetService passwordResetService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           GarageRepository garageRepository,
                           PasswordEncoder passwordEncoder,
                           JwtUtil jwtUtil,
                           SubscriptionService subscriptionService,
                           PasswordResetService passwordResetService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.garageRepository = garageRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.subscriptionService = subscriptionService;
        this.passwordResetService = passwordResetService;
    }

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request) {
        if (request == null || request.getUsername() == null || request.getPassword() == null) {
            throw new BadRequestException("Username/email and password are required");
        }

        String identifier = request.getUsername().trim();
        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmailIgnoreCase(identifier))
                .orElseThrow(() -> new UnauthorizedException("Invalid username or password"));

        verifyAndMigratePassword(user, request.getPassword());

        if (!STATUS_ACTIVE.equalsIgnoreCase(user.getStatus())) {
            throw new ForbiddenException("Tài khoản đã bị khóa hoặc ngừng hoạt động.");
        }

        user.setLastLogin(LocalDateTime.now(VN_ZONE));
        userRepository.save(user);

        return issueAuthenticatedResponse("Login successful", user);
    }

    @Override
    @Transactional
    public LoginResponse registerGarage(RegisterGarageRequest request) {
        validateGarageRegistration(request);

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email này đã được đăng ký trong hệ thống. Vui lòng đăng nhập hoặc sử dụng email khác.");
        }

        String address = (request.getAddress() != null && !request.getAddress().isBlank())
                ? request.getAddress().trim()
                : "Hà Nội";

        Garage garage = new Garage(
                generateUniqueGarageCode(),
                request.getGarageName().trim(),
                address,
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

        subscriptionService.createTrialSubscription(savedGarage);

        Role ownerRole = roleRepository.findByRoleCode(ROLE_GARAGE_OWNER)
                .orElseThrow(() -> new ResourceNotFoundException("GARAGE_OWNER role not initialized"));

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
        owner.setLastLogin(LocalDateTime.now(VN_ZONE));

        User savedOwner = userRepository.save(owner);
        return issueAuthenticatedResponse("Đăng ký xưởng và kích hoạt 14 ngày dùng thử gói Pro thành công!", savedOwner);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isEmailRegistered(String email) {
        if (isBlank(email)) {
            return false;
        }
        return userRepository.existsByEmailIgnoreCase(email.trim());
    }

    @Override
    @Transactional(readOnly = true)
    public UserDTO getMe() {
        Long currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) {
            throw new UnauthorizedException(ERR_AUTH_REQUIRED);
        }

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        return buildUserDtoWithSubscription(user, gId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserDTO> getAllUsers() {
        UserPrincipal currentUser = requireAuthenticatedUser();
        String role = currentUser.getRole();

        if (ROLE_ADMIN.equalsIgnoreCase(role)) {
            return userRepository.findAll().stream()
                    .map(UserDTO::fromEntity)
                    .toList();
        }
        if (ROLE_GARAGE_OWNER.equalsIgnoreCase(role)) {
            Integer garageId = currentUser.getGarageId();
            if (garageId == null) {
                return List.of();
            }
            return userRepository.findByGarage_GarageId(garageId).stream()
                    .filter(u -> u.getRole() == null || !ROLE_ADMIN.equalsIgnoreCase(u.getRole().getRoleCode()))
                    .map(UserDTO::fromEntity)
                    .toList();
        }

        throw new ForbiddenException("You do not have permission to access team user accounts");
    }

    @Override
    @Transactional
    public UserDTO createUser(CreateUserRequest request) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng (GARAGE_OWNER) mới có quyền tạo tài khoản nhân viên.");
        validateStaffCreateInput(request);

        String targetRoleCode = request.getRole() != null ? request.getRole().trim().toUpperCase(Locale.ROOT) : ROLE_STAFF;
        validateAssignableStaffRole(targetRoleCode);

        Role role = roleRepository.findByRoleCode(targetRoleCode)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + targetRoleCode));

        Garage garage = garageRepository.findById(currentUser.getGarageId())
                .orElseThrow(() -> new ResourceNotFoundException("Garage not found"));

        enforceStaffQuota(garage);

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String username = (request.getUsername() != null && !request.getUsername().isBlank())
                ? request.getUsername().trim()
                : generateUniqueUsernameFromEmail(email);

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Tên đăng nhập '" + username + "' đã tồn tại.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email '" + email + "' đã được sử dụng.");
        }

        User newUser = new User();
        newUser.setUsername(username);
        newUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        newUser.setFullName(request.getFullName().trim());
        newUser.setEmail(email);
        newUser.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        newUser.setRole(role);
        newUser.setGarage(garage);
        newUser.setAvatarUrl(request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()
                ? request.getAvatarUrl().trim()
                : DEFAULT_AVATAR);
        newUser.setStatus(STATUS_ACTIVE);

        return UserDTO.fromEntity(userRepository.save(newUser));
    }

    @Override
    @Transactional
    public UserDTO updateUserRole(Long userId, UpdateRoleRequest request) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới có quyền thay đổi vai trò nhân viên.");
        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Không thể tự thay đổi vai trò của chính mình.");
        }

        String requestedRole = (request != null && request.getRole() != null)
                ? request.getRole().trim().toUpperCase(Locale.ROOT)
                : "";
        validateAssignableStaffRole(requestedRole);

        User targetUser = findManagedStaffUser(userId, currentUser, "chỉnh sửa");
        Role newRole = roleRepository.findByRoleCode(requestedRole)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + requestedRole));

        targetUser.setRole(newRole);
        return UserDTO.fromEntity(userRepository.save(targetUser));
    }

    @Override
    @Transactional
    public UserDTO updateUserStatus(Long userId, UpdateUserStatusRequest request) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới có quyền khóa hoặc mở khóa nhân viên.");
        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Không thể tự khóa tài khoản chủ xưởng của chính mình.");
        }

        String targetStatus = (request != null && request.getStatus() != null)
                ? request.getStatus().trim().toUpperCase(Locale.ROOT)
                : "";
        if (!STATUS_ACTIVE.equals(targetStatus) && !STATUS_LOCKED.equals(targetStatus)) {
            throw new BadRequestException("Trạng thái không hợp lệ. Chỉ chấp nhận ACTIVE hoặc LOCKED.");
        }

        User targetUser = findManagedStaffUser(userId, currentUser, "khóa/mở khóa");
        targetUser.setStatus(targetStatus);
        return UserDTO.fromEntity(userRepository.save(targetUser));
    }

    @Override
    @Transactional
    public void deleteUser(Long userId) {
        UserPrincipal currentUser = requireGarageOwner("Chỉ chủ xưởng mới có quyền xóa tài khoản nhân viên.");
        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Không thể xóa tài khoản của chính mình.");
        }

        User targetUser = findManagedStaffUser(userId, currentUser, "xóa");
        passwordResetService.deleteTokensForUser(targetUser.getUserId());

        try {
            userRepository.delete(targetUser);
            userRepository.flush();
        } catch (DataIntegrityViolationException _) {
            throw new ConflictException("Không thể xóa nhân viên đã có bản độ, báo giá hoặc lệnh thi công liên quan. Vui lòng dùng chức năng Khóa tài khoản.");
        }
    }

    private LoginResponse issueAuthenticatedResponse(String message, User user) {
        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        UserDTO userDTO = buildUserDtoWithSubscription(user, gId);
        List<String> permissions = extractPermissionCodes(user);
        String roleCode = user.getRole() != null ? user.getRole().getRoleCode() : "GUEST";
        String token = jwtUtil.generateToken(user.getUserId(), user.getUsername(), roleCode, gId, permissions);
        return LoginResponse.success(message, token, userDTO);
    }

    private void validateGarageRegistration(RegisterGarageRequest req) {
        if (req == null) {
            throw new BadRequestException("Thông tin đăng ký xưởng không được để trống.");
        }
        if (isBlank(req.getGarageName()) || isBlank(req.getOwnerFullName()) || isBlank(req.getPhone())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ Tên xưởng, Chủ xưởng và Số điện thoại.");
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

    private void validateStaffCreateInput(CreateUserRequest req) {
        if (req == null || isBlank(req.getFullName()) || isBlank(req.getEmail())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ Họ tên và Email nhân viên.");
        }
        if (isInvalidEmail(req.getEmail().trim())) {
            throw new BadRequestException("Địa chỉ email nhân viên không hợp lệ.");
        }
        if (req.getPassword() == null || req.getPassword().length() < 6) {
            throw new BadRequestException("Mật khẩu khởi tạo phải có ít nhất 6 ký tự.");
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
        String digits = phone.startsWith("+84") ? phone.substring(3) : (phone.startsWith("0") ? phone.substring(1) : null);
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

    private void verifyAndMigratePassword(User user, String rawPassword) {
        boolean matches = passwordEncoder.matches(rawPassword, user.getPasswordHash());
        if (!matches && rawPassword.equals(user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            matches = true;
        }
        if (!matches) {
            throw new UnauthorizedException("Invalid username or password");
        }
    }

    private UserDTO buildUserDtoWithSubscription(User user, Integer garageId) {
        UserDTO dto = UserDTO.fromEntity(user);
        if (garageId != null) {
            dto.setSubscription(subscriptionService.getSubscriptionInfo(garageId));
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

    private void enforceStaffQuota(Garage garage) {
        SubscriptionInfoDTO subInfo = subscriptionService.getSubscriptionInfo(garage.getGarageId());
        if (subInfo == null || subInfo.getMaxUsers() == null) {
            return;
        }
        long currentStaffCount = userRepository.findByGarage_GarageId(garage.getGarageId()).stream()
                .filter(u -> u.getRole() != null && !ROLE_ADMIN.equalsIgnoreCase(u.getRole().getRoleCode()))
                .count();
        if (currentStaffCount >= subInfo.getMaxUsers()) {
            throw new BadRequestException("Xưởng đã đạt hạn mức " + subInfo.getMaxUsers()
                    + " tài khoản của gói " + subInfo.getPlanName() + ". Vui lòng nâng cấp gói thuê bao.");
        }
    }
}
