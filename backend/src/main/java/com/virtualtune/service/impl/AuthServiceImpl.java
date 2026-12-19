package com.virtualtune.service.impl;

import com.virtualtune.dto.*;
import com.virtualtune.exception.BadRequestException;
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
import com.virtualtune.service.SubscriptionService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_GARAGE_OWNER = "GARAGE_OWNER";
    private static final String ERR_AUTH_REQUIRED = "Full authentication is required";
    private static final String DEFAULT_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final GarageRepository garageRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final SubscriptionService subscriptionService;

    public AuthServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           GarageRepository garageRepository,
                           PasswordEncoder passwordEncoder,
                           JwtUtil jwtUtil,
                           SubscriptionService subscriptionService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.garageRepository = garageRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.subscriptionService = subscriptionService;
    }

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request) {
        if (request == null || request.getUsername() == null || request.getPassword() == null) {
            throw new BadRequestException("Username and password are required");
        }

        User user = userRepository.findByUsername(request.getUsername().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid username or password"));

        verifyAndMigratePassword(user, request.getPassword());

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new ForbiddenException("Account is locked or inactive");
        }

        user.setLastLogin(LocalDateTime.now(VN_ZONE));
        userRepository.save(user);

        Integer gId = user.getGarage() != null ? user.getGarage().getGarageId() : null;
        UserDTO userDTO = buildUserDtoWithSubscription(user, gId);
        List<String> permissions = extractPermissionCodes(user);
        String roleCode = user.getRole() != null ? user.getRole().getRoleCode() : "GUEST";
        String token = jwtUtil.generateToken(user.getUserId(), user.getUsername(), roleCode, gId, permissions);

        return LoginResponse.success("Login successful", token, userDTO);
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
        UserPrincipal currentUser = requireOwnerOrAdmin("You do not have permission to access team user accounts");

        if (ROLE_ADMIN.equalsIgnoreCase(currentUser.getRole())) {
            return userRepository.findAll().stream()
                    .map(UserDTO::fromEntity)
                    .toList();
        }

        Integer garageId = currentUser.getGarageId();
        if (garageId == null) {
            return List.of();
        }
        return userRepository.findByGarage_GarageId(garageId).stream()
                .map(UserDTO::fromEntity)
                .toList();
    }

    @Override
    @Transactional
    public UserDTO createUser(CreateUserRequest request) {
        UserPrincipal currentUser = requireOwnerOrAdmin("Only Garage Owners or Admins can create team accounts");
        validateUniqueUsernameAndEmail(request);

        Role role = roleRepository.findByRoleCode(request.getRole() != null ? request.getRole() : "STAFF")
                .orElseThrow(() -> new ResourceNotFoundException("Role not found"));

        Garage garage = resolveTargetGarageForCreate(currentUser, role, request.getGarageId());
        enforceStaffQuotaIfNeeded(garage, role);

        User newUser = new User();
        newUser.setUsername(request.getUsername().trim());
        newUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        newUser.setFullName(request.getFullName());
        newUser.setEmail(request.getEmail().trim());
        newUser.setPhone(request.getPhone());
        newUser.setRole(role);
        newUser.setGarage(garage);
        newUser.setAvatarUrl(request.getAvatarUrl() != null ? request.getAvatarUrl() : DEFAULT_AVATAR);
        newUser.setStatus("ACTIVE");

        return UserDTO.fromEntity(userRepository.save(newUser));
    }

    @Override
    @Transactional
    public UserDTO updateUserRole(Long userId, UpdateRoleRequest request) {
        UserPrincipal currentUser = requireOwnerOrAdmin("Only Garage Owners or Admins can update team roles");

        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        verifyOwnerGarageScope(currentUser, targetUser, "modify");
        if (ROLE_GARAGE_OWNER.equalsIgnoreCase(currentUser.getRole())
                && ROLE_ADMIN.equalsIgnoreCase(request.getRole())) {
            throw new ForbiddenException("Cannot assign ADMIN role");
        }

        Role newRole = roleRepository.findByRoleCode(request.getRole())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + request.getRole()));

        targetUser.setRole(newRole);
        return UserDTO.fromEntity(userRepository.save(targetUser));
    }

    @Override
    @Transactional
    public void deleteUser(Long userId) {
        UserPrincipal currentUser = requireOwnerOrAdmin("Only Garage Owners or Admins can delete accounts");

        if (currentUser.getUserId().equals(userId)) {
            throw new BadRequestException("Cannot delete your own account");
        }

        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        verifyOwnerGarageScope(currentUser, targetUser, "delete");
        userRepository.delete(targetUser);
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

    private UserPrincipal requireOwnerOrAdmin(String deniedMessage) {
        UserPrincipal currentUser = SecurityUtils.getCurrentUser();
        if (currentUser == null) {
            throw new UnauthorizedException(ERR_AUTH_REQUIRED);
        }
        if (!ROLE_ADMIN.equalsIgnoreCase(currentUser.getRole())
                && !ROLE_GARAGE_OWNER.equalsIgnoreCase(currentUser.getRole())) {
            throw new ForbiddenException(deniedMessage);
        }
        return currentUser;
    }

    private void validateUniqueUsernameAndEmail(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BadRequestException("Username already exists");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email already exists");
        }
    }

    private Garage resolveTargetGarageForCreate(UserPrincipal currentUser, Role role, Integer requestedGarageId) {
        if (ROLE_GARAGE_OWNER.equalsIgnoreCase(currentUser.getRole())) {
            if (ROLE_ADMIN.equalsIgnoreCase(role.getRoleCode())) {
                throw new ForbiddenException("Garage Owner cannot create ADMIN account");
            }
            return garageRepository.findById(currentUser.getGarageId())
                    .orElseThrow(() -> new ResourceNotFoundException("Garage not found"));
        }
        if (requestedGarageId != null) {
            return garageRepository.findById(requestedGarageId).orElse(null);
        }
        return null;
    }

    private void enforceStaffQuotaIfNeeded(Garage garage, Role role) {
        if (garage == null || ROLE_ADMIN.equalsIgnoreCase(role.getRoleCode())) {
            return;
        }
        SubscriptionInfoDTO subInfo = subscriptionService.getSubscriptionInfo(garage.getGarageId());
        if (subInfo == null || subInfo.getMaxUsers() == null) {
            return;
        }
        long currentStaffCount = userRepository.findByGarage_GarageId(garage.getGarageId()).stream()
                .filter(u -> u.getRole() != null && !ROLE_ADMIN.equalsIgnoreCase(u.getRole().getRoleCode()))
                .count();
        if (currentStaffCount >= subInfo.getMaxUsers()) {
            throw new BadRequestException("Garage has reached its plan limit (" + subInfo.getMaxUsers() + " staff accounts). Please upgrade your plan.");
        }
    }

    private void verifyOwnerGarageScope(UserPrincipal currentUser, User targetUser, String action) {
        if (ROLE_GARAGE_OWNER.equalsIgnoreCase(currentUser.getRole())
                && (targetUser.getGarage() == null
                || !targetUser.getGarage().getGarageId().equals(currentUser.getGarageId()))) {
            throw new ForbiddenException("Cannot " + action + " users outside your own garage");
        }
    }
}
