package com.virtualtune.controller;

import com.virtualtune.dto.SubscriptionInfoDTO;
import com.virtualtune.dto.UpgradePlanRequest;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.model.Plan;
import com.virtualtune.repository.CarBuildRepository;
import com.virtualtune.repository.PlanRepository;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.StaffInvitationService;
import com.virtualtune.service.SubscriptionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private static final Logger log = LoggerFactory.getLogger(SubscriptionController.class);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final PlanRepository planRepository;
    private final SubscriptionService subscriptionService;
    private final StaffInvitationService staffInvitationService;
    private final CarBuildRepository carBuildRepository;

    public SubscriptionController(PlanRepository planRepository,
                                  SubscriptionService subscriptionService,
                                  StaffInvitationService staffInvitationService,
                                  CarBuildRepository carBuildRepository) {
        this.planRepository = planRepository;
        this.subscriptionService = subscriptionService;
        this.staffInvitationService = staffInvitationService;
        this.carBuildRepository = carBuildRepository;
    }

    @GetMapping("/plans")
    public ResponseEntity<List<Plan>> getAvailablePlans() {
        List<Plan> plans = planRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()))
                .toList();
        return ResponseEntity.ok(plans);
    }

    @GetMapping("/my-summary")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<Map<String, Object>> getMySubscriptionSummary() {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        if (current == null || current.getGarageId() == null) {
            throw new ForbiddenException("Không tìm thấy thông tin xưởng của chủ xưởng.");
        }
        Integer garageId = current.getGarageId();
        SubscriptionInfoDTO subInfo = subscriptionService.getSubscriptionInfo(garageId);
        long occupiedSeats = staffInvitationService.countOccupiedStaffSeats(garageId, null);
        long savedBuilds = carBuildRepository.countByGarage_GarageId(garageId);

        Map<String, Object> result = new HashMap<>();
        result.put("subscription", subInfo);
        result.put("occupiedStaffSeats", occupiedSeats);
        result.put("savedBuildsCount", savedBuilds);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/upgrade-request")
    @PreAuthorize("hasRole('GARAGE_OWNER')")
    public ResponseEntity<Map<String, Object>> requestPlanUpgrade(@RequestBody UpgradePlanRequest request) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        if (current == null || current.getGarageId() == null) {
            throw new ForbiddenException("Chỉ chủ xưởng mới được gửi yêu cầu nâng cấp gói.");
        }
        String targetPlan = (request != null && request.getTargetPlanCode() != null && !request.getTargetPlanCode().isBlank())
                ? request.getTargetPlanCode().trim().toUpperCase()
                : "PRO";
        if (planRepository.findByCodeIgnoreCase(targetPlan).isEmpty()) {
            throw new BadRequestException("Gói thuê bao yêu cầu không hợp lệ: " + targetPlan);
        }
        String cycle = (request != null && "ANNUAL".equalsIgnoreCase(request.getBillingCycle())) ? "ANNUAL" : "MONTHLY";
        log.info("[Upgrade Request] Garage #{} ({}) requested plan {} ({}) at {}",
                current.getGarageId(), current.getGarageName(), targetPlan, cycle, LocalDateTime.now(VN_ZONE));

        return ResponseEntity.ok(Map.of(
                "success", true,
                "targetPlanCode", targetPlan,
                "billingCycle", cycle,
                "message", "Đã ghi nhận yêu cầu nâng cấp lên gói " + targetPlan
                        + ". Quản trị viên VIRTUAL TUNE sẽ liên hệ xác nhận và kích hoạt gói cho xưởng của bạn."
        ));
    }
}
