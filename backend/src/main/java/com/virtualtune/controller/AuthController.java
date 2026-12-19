package com.virtualtune.controller;

import com.virtualtune.dto.*;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String KEY_SUCCESS = "success";
    private static final String KEY_MESSAGE = "message";

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final EmailVerificationService emailVerificationService;
    private final StaffInvitationService staffInvitationService;

    public AuthController(AuthService authService,
                          PasswordResetService passwordResetService,
                          EmailVerificationService emailVerificationService,
                          StaffInvitationService staffInvitationService) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.emailVerificationService = emailVerificationService;
        this.staffInvitationService = staffInvitationService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request, HttpServletRequest servletRequest) {
        String ip = RateLimitService.extractClientIp(servletRequest);
        return ResponseEntity.ok(authService.login(request, ip));
    }

    @PostMapping("/register-garage")
    public ResponseEntity<RegisterGarageResponse> registerGarage(@RequestBody RegisterGarageRequest request) {
        RegisterGarageResponse response = authService.registerGarage(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/check-email")
    public ResponseEntity<CheckEmailResponse> checkEmail(@RequestParam String email, HttpServletRequest servletRequest) {
        String ip = RateLimitService.extractClientIp(servletRequest);
        return ResponseEntity.ok(authService.checkEmailStatus(email, ip));
    }

    @GetMapping("/verify-email/validate")
    public ResponseEntity<TokenValidationResponse> validateVerificationToken(@RequestParam String token) {
        return ResponseEntity.ok(emailVerificationService.validateToken(token));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<LoginResponse> verifyEmail(@RequestBody VerifyEmailRequest request) {
        String token = request != null ? request.getToken() : null;
        return ResponseEntity.ok(emailVerificationService.verifyEmailToken(token));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<RegisterGarageResponse> resendVerification(@RequestBody ResendVerificationRequest request,
                                                                     HttpServletRequest servletRequest) {
        String ip = RateLimitService.extractClientIp(servletRequest);
        return ResponseEntity.ok(emailVerificationService.resendVerificationEmail(request, ip));
    }

    @PostMapping("/change-unverified-email")
    public ResponseEntity<RegisterGarageResponse> changeUnverifiedEmail(@RequestBody ChangeUnverifiedEmailRequest request,
                                                                        HttpServletRequest servletRequest) {
        String ip = RateLimitService.extractClientIp(servletRequest);
        return ResponseEntity.ok(emailVerificationService.changeUnverifiedEmail(request, ip));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ForgotPasswordResponse> forgotPassword(@RequestBody ForgotPasswordRequest request,
                                                                 HttpServletRequest servletRequest) {
        String ip = RateLimitService.extractClientIp(servletRequest);
        return ResponseEntity.ok(passwordResetService.requestPasswordReset(request, ip));
    }

    @GetMapping("/reset-password/validate")
    public ResponseEntity<TokenValidationResponse> validateResetToken(@RequestParam String token) {
        return ResponseEntity.ok(passwordResetService.validateResetToken(token));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, Object>> resetPassword(@RequestBody ResetPasswordRequest request) {
        String email = passwordResetService.resetPassword(request);
        return ResponseEntity.ok(Map.of(
                KEY_SUCCESS, true,
                "email", email != null ? email : "",
                KEY_MESSAGE, "Đã đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới."
        ));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout() {
        return ResponseEntity.ok(Map.of(KEY_SUCCESS, true, KEY_MESSAGE, "Đã đăng xuất."));
    }

    @GetMapping("/me")
    public ResponseEntity<UserDTO> getMe() {
        return ResponseEntity.ok(authService.getMe());
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('GARAGE_OWNER', 'ADMIN')")
    public ResponseEntity<List<UserDTO>> getAllUsers(@RequestParam(required = false) Integer garageId) {
        return ResponseEntity.ok(authService.getAllUsers(garageId));
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<Object> rejectDirectCreateUser() {
        // Decision 3A: Staff are invited by email only; no temporary passwords allowed.
        throw new BadRequestException("Nhân viên chỉ được mời qua email để tự đặt mật khẩu. Vui lòng sử dụng API /api/auth/invitations.");
    }

    @PostMapping("/invitations")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<InviteStaffResponse> inviteStaff(@RequestBody InviteStaffRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(staffInvitationService.inviteStaff(request));
    }

    @PostMapping("/invitations/{id}/resend")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<InviteStaffResponse> resendInvitation(@PathVariable Long id,
                                                                @RequestBody(required = false) Map<String, String> body) {
        String origin = body != null ? body.get("frontendOrigin") : null;
        return ResponseEntity.ok(staffInvitationService.resendInvitation(id, origin));
    }

    @DeleteMapping("/invitations/{id}")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<Map<String, Object>> cancelInvitation(@PathVariable Long id) {
        staffInvitationService.cancelInvitation(id);
        return ResponseEntity.ok(Map.of(
                KEY_SUCCESS, true,
                KEY_MESSAGE, "Đã hủy lời mời nhân viên và vô hiệu liên kết."
        ));
    }

    @GetMapping("/invitations/validate")
    public ResponseEntity<InvitationValidationResponse> validateInvitation(@RequestParam String token) {
        return ResponseEntity.ok(staffInvitationService.validateInvitationToken(token));
    }

    @PostMapping("/invitations/accept")
    public ResponseEntity<LoginResponse> acceptInvitation(@RequestBody AcceptInvitationRequest request) {
        return ResponseEntity.ok(staffInvitationService.acceptInvitation(request));
    }

    @PutMapping("/users/{id}/role")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<UserDTO> updateUserRole(@PathVariable Long id, @RequestBody UpdateRoleRequest request) {
        return ResponseEntity.ok(authService.updateUserRole(id, request));
    }

    @GetMapping("/users/{id}/handover-summary")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<StaffHandoverSummaryDTO> getHandoverSummary(@PathVariable Long id) {
        return ResponseEntity.ok(authService.getStaffHandoverSummary(id));
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<UserDTO> updateUserStatus(@PathVariable Long id, @RequestBody UpdateUserStatusRequest request) {
        return ResponseEntity.ok(authService.updateUserStatus(id, request));
    }

    @PostMapping("/users/{id}/send-reset-link")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<ForgotPasswordResponse> sendStaffResetLink(@PathVariable Long id,
                                                                     @RequestBody(required = false) Map<String, String> body) {
        String origin = body != null ? body.get("frontendOrigin") : null;
        return ResponseEntity.ok(passwordResetService.sendDirectResetForStaff(id, origin));
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<Map<String, Object>> deleteOrArchiveUser(
            @PathVariable Long id,
            @RequestBody(required = false) ArchiveOrDeleteStaffRequest request) {
        return ResponseEntity.ok(authService.archiveOrDeleteUser(id, request));
    }
}
