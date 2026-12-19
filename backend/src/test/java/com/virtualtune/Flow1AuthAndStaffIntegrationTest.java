package com.virtualtune;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import com.virtualtune.dto.*;
import com.virtualtune.model.*;
import com.virtualtune.repository.*;
import com.virtualtune.service.EmailVerificationService;
import com.virtualtune.service.RateLimitService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.net.URI;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class Flow1AuthAndStaffIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private RateLimitService rateLimitService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private GarageRepository garageRepository;
    @Autowired
    private PlanRepository planRepository;
    @Autowired
    private SubscriptionRepository subscriptionRepository;
    @Autowired
    private EmailVerificationTokenRepository verificationTokenRepository;
    @Autowired
    private StaffInvitationRepository invitationRepository;
    @Autowired
    private CrmLeadRepository crmLeadRepository;
    @Autowired
    private QuotationRepository quotationRepository;
    @Autowired
    private WorkOrderRepository workOrderRepository;
    @Autowired
    private EmailVerificationService emailVerificationService;

    @BeforeEach
    void clearRateLimiter() {
        rateLimitService.clearAllForTests();
    }

    private String extractQueryToken(String url) {
        String query = URI.create(url).getQuery();
        for (String pair : query.split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2 && "token".equals(kv[0])) {
                return kv[1];
            }
        }
        throw new IllegalArgumentException("No token found in URL: " + url);
    }

    private String registerAndVerifyNewGarage(String prefix) throws Exception {
        String email = prefix + "_" + UUID.randomUUID().toString().substring(0, 6) + "@garage-test.vn";
        RegisterGarageRequest reg = new RegisterGarageRequest();
        reg.setGarageName("Xưởng Độ " + prefix);
        reg.setOwnerFullName("Chủ Xưởng " + prefix);
        reg.setEmail(email);
        reg.setPhone("0912345678");
        reg.setPassword("StrongPass#2026");
        reg.setAcceptedTerms(true);

        MvcResult regRes = mockMvc.perform(post("/api/auth/register-garage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.requiresVerification", is(true)))
                .andReturn();

        String devLink = JsonPath.read(regRes.getResponse().getContentAsString(), "$.devVerificationLink");
        String rawToken = extractQueryToken(devLink);

        VerifyEmailRequest verifyReq = new VerifyEmailRequest();
        verifyReq.setToken(rawToken);
        MvcResult verifyRes = mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andReturn();

        return JsonPath.read(verifyRes.getResponse().getContentAsString(), "$.token");
    }

    @Test
    @DisplayName("1. Registration creates unverified Owner with NO trial yet; duplicate unverified/verified handled; login redirects to verify")
    void testRegistrationVerificationLifecycleAndCleanup() throws Exception {
        String email = "owner_" + UUID.randomUUID().toString().substring(0, 6) + "@hanoi-tuning.vn";
        long garageCountBefore = garageRepository.count();

        RegisterGarageRequest reg = new RegisterGarageRequest();
        reg.setGarageName("Hanoi Apex Tuning");
        reg.setOwnerFullName("Nguyễn Hoàng");
        reg.setEmail(email);
        reg.setPhone("0988123456");
        reg.setPassword("StrongPass#2026");
        reg.setAcceptedTerms(true);

        MvcResult regRes = mockMvc.perform(post("/api/auth/register-garage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.requiresVerification", is(true)))
                .andExpect(jsonPath("$.token").doesNotExist())
                .andReturn();

        User createdOwner = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(createdOwner.getEmailVerifiedAt()).isNull();
        // Decision 1D: Trial must NOT start before email verification
        assertThat(subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(
                createdOwner.getGarage().getGarageId())).isEmpty();

        // Duplicate registration while still unverified does NOT create a second garage
        mockMvc.perform(post("/api/auth/register-garage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("EMAIL_UNVERIFIED_EXISTS")));
        assertThat(garageRepository.count()).isEqualTo(garageCountBefore + 1);

        // Login with unverified account does NOT return wrong-password error even if password differs
        LoginRequest badPwdLogin = new LoginRequest(email, "WrongPassword!");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badPwdLogin)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code", is("EMAIL_NOT_VERIFIED")))
                .andExpect(jsonPath("$.email", is(email)));

        // Expired token test
        String firstLink = JsonPath.read(regRes.getResponse().getContentAsString(), "$.devVerificationLink");
        String firstToken = extractQueryToken(firstLink);
        EmailVerificationToken tokenEntity = verificationTokenRepository.findTopByUser_UserIdOrderByCreatedAtDesc(
                createdOwner.getUserId()).orElseThrow();
        tokenEntity.setExpiresAt(LocalDateTime.now(VN_ZONE).minusHours(1));
        verificationTokenRepository.save(tokenEntity);

        VerifyEmailRequest expiredVerify = new VerifyEmailRequest();
        expiredVerify.setToken(firstToken);
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(expiredVerify)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("VERIFICATION_TOKEN_EXPIRED")));

        // Resend verification + 60-second cooldown check
        ResendVerificationRequest resendReq = new ResendVerificationRequest();
        resendReq.setEmail(email);
        MvcResult resendRes = mockMvc.perform(post("/api/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(resendReq)))
                .andExpect(status().isOk())
                .andReturn();

        // Immediate second resend is blocked by 60s cooldown
        mockMvc.perform(post("/api/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(resendReq)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code", is("RATE_LIMITED")));

        // Valid verification activates 14-day Pro Trial and auto-logins
        String freshLink = JsonPath.read(resendRes.getResponse().getContentAsString(), "$.devVerificationLink");
        VerifyEmailRequest validVerify = new VerifyEmailRequest();
        validVerify.setToken(extractQueryToken(freshLink));
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validVerify)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.emailVerified", is(true)))
                .andExpect(jsonPath("$.user.subscription.effectiveStatus", is("TRIAL")))
                .andExpect(jsonPath("$.user.subscription.planCode", is("PRO")));

        // Reusing the same verification token is rejected
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validVerify)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("VERIFICATION_TOKEN_USED")));

        // Duplicate registration after verification returns EMAIL_ALREADY_VERIFIED
        mockMvc.perform(post("/api/auth/register-garage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("EMAIL_ALREADY_VERIFIED")));
    }

    @Test
    @DisplayName("2. Scheduled cleanup removes unverified accounts older than 7 days & Admin manual verify (ADM-09) works")
    void testUnverifiedCleanupAndAdminManualVerify() throws Exception {
        // Stale unverified account (> 7 days)
        String staleEmail = "stale_" + UUID.randomUUID().toString().substring(0, 6) + "@stale-garage.vn";
        RegisterGarageRequest staleReg = new RegisterGarageRequest();
        staleReg.setGarageName("Stale Garage");
        staleReg.setOwnerFullName("Stale Owner");
        staleReg.setEmail(staleEmail);
        staleReg.setPhone("0911222333");
        staleReg.setPassword("StrongPass#2026");

        mockMvc.perform(post("/api/auth/register-garage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(staleReg)))
                .andExpect(status().isCreated());

        User staleUser = userRepository.findByEmailIgnoreCase(staleEmail).orElseThrow();
        staleUser.setCreatedAt(LocalDateTime.now(VN_ZONE).minusDays(8));
        userRepository.save(staleUser);

        int purged = emailVerificationService.purgeExpiredUnverifiedAccounts();
        assertThat(purged).isGreaterThanOrEqualTo(1);
        assertThat(userRepository.findByEmailIgnoreCase(staleEmail)).isEmpty();

        // Admin manual verify (ADM-09)
        String demoOwnerEmail = "manual_" + UUID.randomUUID().toString().substring(0, 6) + "@demo-garage.vn";
        staleReg.setGarageName("Manual Demo Garage");
        staleReg.setEmail(demoOwnerEmail);
        mockMvc.perform(post("/api/auth/register-garage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(staleReg)))
                .andExpect(status().isCreated());
        User manualUser = userRepository.findByEmailIgnoreCase(demoOwnerEmail).orElseThrow();

        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin", "password123"))))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = JsonPath.read(adminLogin.getResponse().getContentAsString(), "$.token");

        mockMvc.perform(post("/api/admin/users/" + manualUser.getUserId() + "/verify-email")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified", is(true)))
                .andExpect(jsonPath("$.subscription.effectiveStatus", is("TRIAL")));
    }

    @Test
    @DisplayName("3. Forgot-password does not reveal email existence & password reset invalidates old JWT sessions (AUTH-09)")
    void testForgotPasswordPrivacyAndResetInvalidatesOldSessions() throws Exception {
        String ownerToken = registerAndVerifyNewGarage("resetflow");
        MvcResult meRes = mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andReturn();
        String existingEmail = JsonPath.read(meRes.getResponse().getContentAsString(), "$.email");

        // Request for non-existent email
        ForgotPasswordRequest unknownReq = new ForgotPasswordRequest();
        unknownReq.setEmail("never.registered.xyz@nowhere.vn");
        MvcResult unknownRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unknownReq)))
                .andExpect(status().isOk())
                .andReturn();

        // 60s cooldown applies equally even to non-existent emails (no existence leak via rate limit!)
        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unknownReq)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code", is("RATE_LIMITED")));

        // Request for existing email returns exact same message & expiresInMinutes
        ForgotPasswordRequest knownReq = new ForgotPasswordRequest();
        knownReq.setEmail(existingEmail);
        MvcResult knownRes = mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(knownReq)))
                .andExpect(status().isOk())
                .andReturn();

        String msgUnknown = JsonPath.read(unknownRes.getResponse().getContentAsString(), "$.message");
        String msgKnown = JsonPath.read(knownRes.getResponse().getContentAsString(), "$.message");
        assertThat(msgUnknown).isEqualTo(msgKnown);

        String devResetLink = JsonPath.read(knownRes.getResponse().getContentAsString(), "$.devResetLink");
        String resetToken = extractQueryToken(devResetLink);

        // Pre-open token validation succeeds before showing form
        mockMvc.perform(get("/api/auth/reset-password/validate").param("token", resetToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid", is(true)));

        // Reset password
        ResetPasswordRequest resetReq = new ResetPasswordRequest();
        resetReq.setToken(resetToken);
        resetReq.setNewPassword("BrandNewPass#99");
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(resetReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is(existingEmail)));

        // Old JWT session is immediately invalidated!
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isUnauthorized());

        // Reusing reset token fails immediately on pre-open validation
        mockMvc.perform(get("/api/auth/reset-password/validate").param("token", resetToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("RESET_TOKEN_USED")));
    }

    @Test
    @DisplayName("4. Staff invitations: seat limit (ACTIVE + PENDING), resend, cancel, expiry, accept, and unlock at seat limit")
    void testStaffInvitationSeatLimitAndUnlockAtLimit() throws Exception {
        String ownerToken = registerAndVerifyNewGarage("seatlimit");
        MvcResult meRes = mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andReturn();
        Integer garageId = JsonPath.read(meRes.getResponse().getContentAsString(), "$.garageId");

        // Switch garage to STARTER plan (maxUsers = 5) to test seat limit cleanly
        Garage garage = garageRepository.findById(garageId).orElseThrow();
        Plan starterPlan = planRepository.findByCodeIgnoreCase("STARTER").orElseThrow();
        Subscription sub = subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garageId).orElseThrow();
        sub.setPlan(starterPlan);
        sub.setStatus(Subscription.STATUS_ACTIVE);
        subscriptionRepository.save(sub);

        // Direct temporary-password user creation is rejected (Decision 3A)
        mockMvc.perform(post("/api/auth/users")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // 1. Invite Staff #1, Resend (invalidates old token), then Accept
        InviteStaffRequest inv1 = new InviteStaffRequest();
        inv1.setFullName("Nhân Viên Tư Vấn 1");
        inv1.setEmail("s1_" + UUID.randomUUID().toString().substring(0, 5) + "@garage.vn");
        inv1.setRole("STAFF");
        inv1.setWorkGroup("SALES");

        MvcResult inv1Res = mockMvc.perform(post("/api/auth/invitations")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(inv1)))
                .andExpect(status().isCreated())
                .andReturn();
        Number inv1Id = JsonPath.read(inv1Res.getResponse().getContentAsString(), "$.invitationId");
        String oldToken1 = extractQueryToken(JsonPath.read(inv1Res.getResponse().getContentAsString(), "$.devInviteLink"));

        MvcResult resend1Res = mockMvc.perform(post("/api/auth/invitations/" + inv1Id + "/resend")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andReturn();
        String newToken1 = extractQueryToken(JsonPath.read(resend1Res.getResponse().getContentAsString(), "$.devInviteLink"));

        // Old invite link is invalidated after resend
        mockMvc.perform(get("/api/auth/invitations/validate").param("token", oldToken1))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("INVITATION_CANCELLED")));

        // Accept new link -> staff becomes ACTIVE and emailVerified = true
        AcceptInvitationRequest accept1 = new AcceptInvitationRequest();
        accept1.setToken(newToken1);
        accept1.setPassword("StaffPass#2026");
        MvcResult staff1Login = mockMvc.perform(post("/api/auth/invitations/accept")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(accept1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.status", is("ACTIVE")))
                .andExpect(jsonPath("$.user.emailVerified", is(true)))
                .andExpect(jsonPath("$.user.workGroup", is("SALES")))
                .andReturn();
        Number staff1UserId = JsonPath.read(staff1Login.getResponse().getContentAsString(), "$.user.id");

        // 2. Invite Staff #2..#5 (4 PENDING + 1 ACTIVE = 5/5 seats full!)
        Long[] inviteIds = new Long[4];
        for (int i = 0; i < 4; i++) {
            InviteStaffRequest req = new InviteStaffRequest();
            req.setFullName("Thợ Máy " + (i + 2));
            req.setEmail("s" + (i + 2) + "_" + UUID.randomUUID().toString().substring(0, 5) + "@garage.vn");
            req.setRole("STAFF");
            req.setWorkGroup("TECHNICIAN");
            MvcResult r = mockMvc.perform(post("/api/auth/invitations")
                            .header("Authorization", "Bearer " + ownerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(req)))
                    .andExpect(status().isCreated())
                    .andReturn();
            Number idNum = JsonPath.read(r.getResponse().getContentAsString(), "$.invitationId");
            inviteIds[i] = idNum.longValue();
        }

        // 6th invite is blocked by seat limit (5/5 occupied by 1 ACTIVE + 4 PENDING)
        InviteStaffRequest overLimit = new InviteStaffRequest();
        overLimit.setFullName("Vượt Trần");
        overLimit.setEmail("over_" + UUID.randomUUID().toString().substring(0, 5) + "@garage.vn");
        overLimit.setRole("STAFF");
        overLimit.setWorkGroup("SALES");
        mockMvc.perform(post("/api/auth/invitations")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overLimit)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("SEAT_LIMIT_REACHED")));

        // Cancel one pending invite -> frees 1 seat (4/5), then expire another invite -> frees 1 seat (3/5)
        mockMvc.perform(delete("/api/auth/invitations/" + inviteIds[0])
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk());

        StaffInvitation expInv = invitationRepository.findById(inviteIds[1]).orElseThrow();
        expInv.setExpiresAt(LocalDateTime.now(VN_ZONE).minusDays(1));
        invitationRepository.save(expInv);

        // Lock Staff #1 -> LOCKED does NOT count toward seat limit! Now 2 PENDING = 2/5 occupied.
        UpdateUserStatusRequest lockReq = new UpdateUserStatusRequest();
        lockReq.setStatus("LOCKED");
        mockMvc.perform(patch("/api/auth/users/" + staff1UserId + "/status")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("LOCKED")));

        // Fill remaining 3 seats with new PENDING invitations so garage is back at 5/5 PENDING seats
        for (int i = 0; i < 3; i++) {
            InviteStaffRequest fill = new InviteStaffRequest();
            fill.setFullName("Bổ Sung " + i);
            fill.setEmail("fill" + i + "_" + UUID.randomUUID().toString().substring(0, 5) + "@garage.vn");
            fill.setRole("LEAD_TECHNICIAN");
            fill.setWorkGroup("TECHNICIAN");
            mockMvc.perform(post("/api/auth/invitations")
                            .header("Authorization", "Bearer " + ownerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(fill)))
                    .andExpect(status().isCreated());
        }

        // Unlocking LOCKED Staff #1 when 5/5 seats are occupied MUST be rejected with SEAT_LIMIT_REACHED (Decision 2B)
        UpdateUserStatusRequest unlockReq = new UpdateUserStatusRequest();
        unlockReq.setStatus("ACTIVE");
        mockMvc.perform(patch("/api/auth/users/" + staff1UserId + "/status")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unlockReq)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("SEAT_LIMIT_REACHED")));
    }

    @Test
    @DisplayName("5. Read-only garage rules (4B), multi-garage isolation, handover on lock (AUTH-08), and Archive vs Hard Delete")
    void testReadOnlyRulesDataIsolationAndHandover() throws Exception {
        String ownerAToken = registerAndVerifyNewGarage("garageA");
        String ownerBToken = registerAndVerifyNewGarage("garageB");

        Integer garageAId = JsonPath.read(mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + ownerAToken)).andReturn().getResponse().getContentAsString(), "$.garageId");
        Garage garageA = garageRepository.findById(garageAId).orElseThrow();

        // Create three ACTIVE staff (one completely clean with no related data) and one PENDING invite in Garage A
        Long staffA1Id = inviteAndAcceptStaff(ownerAToken, "staffA1", "TECHNICIAN");
        Long staffA2Id = inviteAndAcceptStaff(ownerAToken, "staffA2", "TECHNICIAN");
        Long staffCleanId = inviteAndAcceptStaff(ownerAToken, "staffClean", "SALES");

        InviteStaffRequest pendingReq = new InviteStaffRequest();
        pendingReq.setFullName("Pending A3");
        pendingReq.setEmail("pa3_" + UUID.randomUUID().toString().substring(0, 5) + "@ga.vn");
        pendingReq.setRole("STAFF");
        pendingReq.setWorkGroup("SALES");
        MvcResult pendingRes = mockMvc.perform(post("/api/auth/invitations")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pendingReq)))
                .andExpect(status().isCreated())
                .andReturn();
        Number pendingInvId = JsonPath.read(pendingRes.getResponse().getContentAsString(), "$.invitationId");

        // Multi-garage isolation: Garage B owner CANNOT lock, role-change, or send reset link to Garage A's staff
        UpdateUserStatusRequest lockTry = new UpdateUserStatusRequest();
        lockTry.setStatus("LOCKED");
        mockMvc.perform(patch("/api/auth/users/" + staffA1Id + "/status")
                        .header("Authorization", "Bearer " + ownerBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockTry)))
                .andExpect(status().isForbidden());

        // Assign 1 open CrmLead and 1 open WorkOrder to staffA1 to verify AUTH-08 handover!
        User staffA1 = userRepository.findById(staffA1Id).orElseThrow();
        CrmLead lead = new CrmLead();
        lead.setGarage(garageA);
        lead.setAssignedStaff(staffA1);
        lead.setCustomerName("Khách Lead Bàn Giao");
        lead.setStatus("CONSULTING");
        crmLeadRepository.save(lead);

        Quotation quote = new Quotation();
        quote.setQuotationNumber("VT-QTE-HO-" + UUID.randomUUID().toString().substring(0, 5));
        quote.setCarModel("Ferrari 458 Spider");
        quote.setCustomerName("Khách WO");
        quote.setGarage(garageA);
        quote.setStatus("APPROVED");
        Quotation savedQuote = quotationRepository.save(quote);

        WorkOrder wo = new WorkOrder();
        wo.setWorkOrderNumber("WO-HO-" + UUID.randomUUID().toString().substring(0, 5));
        wo.setQuotation(savedQuote);
        wo.setTechnician(staffA1);
        wo.setVehicleModel("Ferrari 458 Spider");
        wo.setGarage(garageA);
        wo.setStatus("IN_PROGRESS");
        wo.setProgress(40);
        WorkOrder savedWo = workOrderRepository.save(wo);

        // Put Garage A into EXPIRED (read-only) mode to test Decision 4B + Handover simultaneously!
        Subscription subA = subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garageAId).orElseThrow();
        subA.setStatus(Subscription.STATUS_EXPIRED);
        subA.setEndDate(LocalDateTime.now(VN_ZONE).minusDays(2));
        subscriptionRepository.save(subA);

        // Read-only BLOCKS: new invitation & role change
        InviteStaffRequest blockedInv = new InviteStaffRequest();
        blockedInv.setFullName("Blocked");
        blockedInv.setEmail("blocked_" + UUID.randomUUID().toString().substring(0, 5) + "@ga.vn");
        blockedInv.setRole("STAFF");
        blockedInv.setWorkGroup("SALES");
        mockMvc.perform(post("/api/auth/invitations")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(blockedInv)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", is("SUBSCRIPTION_READ_ONLY")));

        mockMvc.perform(put("/api/auth/users/" + staffA2Id + "/role")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateRoleRequest("LEAD_TECHNICIAN"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", is("SUBSCRIPTION_READ_ONLY")));

        // Read-only ALLOWS: send password-reset link & cancel pending invitation
        mockMvc.perform(post("/api/auth/users/" + staffA2Id + "/send-reset-link")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/auth/invitations/" + pendingInvId)
                        .header("Authorization", "Bearer " + ownerAToken))
                .andExpect(status().isOk());

        // Locking staffA1 WITHOUT handover fails with HANDOVER_REQUIRED
        mockMvc.perform(patch("/api/auth/users/" + staffA1Id + "/status")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockTry)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("HANDOVER_REQUIRED")));

        // Locking staffA1 WITH handover recipient = staffA2 succeeds even in read-only mode & transfers Lead + WO
        UpdateUserStatusRequest lockWithHandover = new UpdateUserStatusRequest();
        lockWithHandover.setStatus("LOCKED");
        lockWithHandover.setHandoverRecipientUserId(staffA2Id);
        lockWithHandover.setConfirmHandover(true);
        mockMvc.perform(patch("/api/auth/users/" + staffA1Id + "/status")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockWithHandover)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("LOCKED")));

        assertThat(workOrderRepository.findById(savedWo.getWorkOrderId()).orElseThrow().getTechnician().getUserId())
                .isEqualTo(staffA2Id);
        assertThat(crmLeadRepository.findById(lead.getLeadId()).orElseThrow().getAssignedStaff().getUserId())
                .isEqualTo(staffA2Id);

        // Read-only BLOCKS unlocking staffA1
        UpdateUserStatusRequest unlockTry = new UpdateUserStatusRequest();
        unlockTry.setStatus("ACTIVE");
        mockMvc.perform(patch("/api/auth/users/" + staffA1Id + "/status")
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unlockTry)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", is("SUBSCRIPTION_READ_ONLY")));

        // Delete staffA2 (who now has related Lead & WO; pass handover back to Owner) -> becomes ARCHIVED!
        Long ownerAUserId = ((Number) JsonPath.read(mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + ownerAToken)).andReturn().getResponse().getContentAsString(), "$.id")).longValue();
        ArchiveOrDeleteStaffRequest archiveReq = new ArchiveOrDeleteStaffRequest();
        archiveReq.setHandoverRecipientUserId(ownerAUserId);
        archiveReq.setConfirmHandover(true);
        mockMvc.perform(delete("/api/auth/users/" + staffA2Id)
                        .header("Authorization", "Bearer " + ownerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(archiveReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.action", is("ARCHIVED")));

        // Delete staffClean (who never had any related data!) -> performs HARD DELETE even in read-only mode!
        mockMvc.perform(delete("/api/auth/users/" + staffCleanId)
                        .header("Authorization", "Bearer " + ownerAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.action", is("DELETED")));
        assertThat(userRepository.findById(staffCleanId)).isEmpty();
    }

    @Test
    @DisplayName("6. Login brute-force temporary lockout (NFR-03) and LOCKED account error message")
    void testLoginBruteForceLockoutAndLockedAccountMessage() throws Exception {
        String ownerToken = registerAndVerifyNewGarage("lockout");
        Long staffId = inviteAndAcceptStaff(ownerToken, "lockstaff", "SALES");
        String staffEmail = userRepository.findById(staffId).orElseThrow().getEmail();

        // 4 failed attempts -> 401 INVALID_CREDENTIALS with incrementing failedAttempts
        for (int attempt = 1; attempt <= 4; attempt++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new LoginRequest(staffEmail, "Wrong#" + attempt))))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code", is("INVALID_CREDENTIALS")))
                    .andExpect(jsonPath("$.message", is("Email hoặc mật khẩu không đúng")))
                    .andExpect(jsonPath("$.failedAttempts", is(attempt)));
        }

        // 5th failed attempt -> 429 ACCOUNT_TEMP_LOCKED with retryAfterSeconds > 0
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(staffEmail, "Wrong#5"))))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code", is("ACCOUNT_TEMP_LOCKED")))
                .andExpect(jsonPath("$.retryAfterSeconds", greaterThan(0)));

        // Clear temporary lockout in DB, then lock account administratively and verify LOCKED message
        User staffUser = userRepository.findById(staffId).orElseThrow();
        staffUser.setLockedUntil(null);
        staffUser.setFailedLoginAttempts(0);
        userRepository.save(staffUser);

        UpdateUserStatusRequest lockReq = new UpdateUserStatusRequest();
        lockReq.setStatus("LOCKED");
        mockMvc.perform(patch("/api/auth/users/" + staffId + "/status")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockReq)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(staffEmail, "StaffPass#2026"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code", is("ACCOUNT_LOCKED")))
                .andExpect(jsonPath("$.message", is("Tài khoản đã bị khóa, vui lòng liên hệ chủ xưởng")));
    }

    private Long inviteAndAcceptStaff(String ownerToken, String prefix, String workGroup) throws Exception {
        InviteStaffRequest req = new InviteStaffRequest();
        req.setFullName("Staff " + prefix);
        req.setEmail(prefix + "_" + UUID.randomUUID().toString().substring(0, 5) + "@ga.vn");
        req.setRole("STAFF");
        req.setWorkGroup(workGroup);

        MvcResult invRes = mockMvc.perform(post("/api/auth/invitations")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        String rawToken = extractQueryToken(JsonPath.read(invRes.getResponse().getContentAsString(), "$.devInviteLink"));

        AcceptInvitationRequest accept = new AcceptInvitationRequest();
        accept.setToken(rawToken);
        accept.setPassword("StaffPass#2026");
        MvcResult accRes = mockMvc.perform(post("/api/auth/invitations/accept")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(accept)))
                .andExpect(status().isOk())
                .andReturn();
        Number id = JsonPath.read(accRes.getResponse().getContentAsString(), "$.user.id");
        return id.longValue();
    }
}
