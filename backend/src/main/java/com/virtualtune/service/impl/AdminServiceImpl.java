package com.virtualtune.service.impl;

import com.virtualtune.dto.*;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ConflictException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.*;
import com.virtualtune.repository.*;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.AdminService;
import com.virtualtune.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

@Service
public class AdminServiceImpl implements AdminService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_LOCKED = "LOCKED";
    private static final String STATUS_TRIAL = "TRIAL";
    private static final String STATUS_EXPIRED = "EXPIRED";
    private static final String CYCLE_ANNUAL = "ANNUAL";
    private static final String CYCLE_MONTHLY = "MONTHLY";

    private final GarageRepository garageRepository;
    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionService subscriptionService;
    private final CarRepository carRepository;
    private final PartRepository partRepository;
    private final UserRepository userRepository;
    private final CarBuildRepository carBuildRepository;
    private final QuotationRepository quotationRepository;
    private final QuotationItemRepository quotationItemRepository;
    private final WorkOrderRepository workOrderRepository;
    private final AuditLogRepository auditLogRepository;

    public AdminServiceImpl(GarageRepository garageRepository,
                            PlanRepository planRepository,
                            SubscriptionRepository subscriptionRepository,
                            SubscriptionService subscriptionService,
                            CarRepository carRepository,
                            PartRepository partRepository,
                            UserRepository userRepository,
                            CarBuildRepository carBuildRepository,
                            QuotationRepository quotationRepository,
                            QuotationItemRepository quotationItemRepository,
                            WorkOrderRepository workOrderRepository,
                            AuditLogRepository auditLogRepository) {
        this.garageRepository = garageRepository;
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.subscriptionService = subscriptionService;
        this.carRepository = carRepository;
        this.partRepository = partRepository;
        this.userRepository = userRepository;
        this.carBuildRepository = carBuildRepository;
        this.quotationRepository = quotationRepository;
        this.quotationItemRepository = quotationItemRepository;
        this.workOrderRepository = workOrderRepository;
        this.auditLogRepository = auditLogRepository;
    }

    // ==================== GARAGES & SUBSCRIPTIONS ====================

    @Override
    @Transactional(readOnly = true)
    public List<AdminGarageDTO> getAllGarages() {
        List<Garage> garages = garageRepository.findAll();
        garages.sort(Comparator.comparing(Garage::getGarageId, Comparator.nullsLast(Comparator.naturalOrder())));
        return garages.stream().map(this::toAdminGarageDTO).toList();
    }

    @Override
    @Transactional
    public AdminGarageDTO createGarage(AdminGarageRequest request) {
        String code = normalizeCode(request.getGarageCode());
        if (code == null) {
            code = generateUniqueGarageCode();
        } else if (garageRepository.existsByGarageCodeIgnoreCase(code)) {
            throw new ConflictException("Garage code '" + code + "' already exists");
        }

        Garage garage = new Garage(
                code,
                request.getGarageName().trim(),
                request.getAddress().trim(),
                isBlank(request.getCity()) ? "Hanoi" : request.getCity().trim(),
                request.getPhone().trim(),
                trimOrNull(request.getEmail())
        );
        garage.setDisplayName(isBlank(request.getDisplayName()) ? garage.getGarageName() : request.getDisplayName().trim());
        garage.setTotalBays(request.getTotalBays() != null ? request.getTotalBays() : 4);
        garage.setActiveBays(request.getActiveBays() != null ? request.getActiveBays() : 0);
        garage.setMonthlyRevenueVnd(0L);
        garage.setStatus(STATUS_ACTIVE);
        garage.setPrimaryColor(isBlank(request.getPrimaryColor()) ? "#0213B2" : request.getPrimaryColor().trim());
        garage.setLogoUrl(trimOrNull(request.getLogoUrl()));
        garage.setReferralCode(isBlank(request.getReferralCode()) ? generateUniqueReferralCode() : request.getReferralCode().trim().toUpperCase(Locale.ROOT));

        Garage saved = garageRepository.save(garage);

        String initialPlanCode = trimOrNull(request.getInitialPlanCode());
        if (initialPlanCode == null || "TRIAL".equalsIgnoreCase(initialPlanCode)) {
            subscriptionService.createTrialSubscription(saved);
        } else {
            Plan plan = planRepository.findByCodeIgnoreCase(initialPlanCode)
                    .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found: " + initialPlanCode));
            String cycle = normalizeBillingCycle(request.getInitialBillingCycle());
            int months = CYCLE_ANNUAL.equals(cycle) ? 12 : 1;
            LocalDateTime now = LocalDateTime.now(VN_ZONE);
            subscriptionRepository.save(new Subscription(saved, plan, cycle, STATUS_ACTIVE, now, now.plusMonths(months)));
        }

        recordAudit("GARAGE", String.valueOf(saved.getGarageId()), saved.getGarageName(), "CREATE",
                "Created garage " + saved.getGarageCode() + " (" + saved.getCity() + ")");
        return toAdminGarageDTO(saved);
    }

    @Override
    @Transactional
    public AdminGarageDTO updateGarage(Integer garageId, AdminGarageRequest request) {
        Garage garage = garageRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Garage not found with ID: " + garageId));

        String newCode = normalizeCode(request.getGarageCode());
        if (newCode != null && !newCode.equalsIgnoreCase(garage.getGarageCode())) {
            if (garageRepository.existsByGarageCodeIgnoreCase(newCode)) {
                throw new ConflictException("Garage code '" + newCode + "' already exists");
            }
            garage.setGarageCode(newCode);
        }

        garage.setGarageName(request.getGarageName().trim());
        if (!isBlank(request.getDisplayName())) {
            garage.setDisplayName(request.getDisplayName().trim());
        }
        garage.setAddress(request.getAddress().trim());
        if (!isBlank(request.getCity())) {
            garage.setCity(request.getCity().trim());
        }
        garage.setPhone(request.getPhone().trim());
        garage.setEmail(trimOrNull(request.getEmail()));
        if (request.getTotalBays() != null) {
            garage.setTotalBays(request.getTotalBays());
        }
        if (request.getActiveBays() != null) {
            garage.setActiveBays(request.getActiveBays());
        }
        if (!isBlank(request.getPrimaryColor())) {
            garage.setPrimaryColor(request.getPrimaryColor().trim());
        }
        if (request.getLogoUrl() != null) {
            garage.setLogoUrl(trimOrNull(request.getLogoUrl()));
        }
        if (!isBlank(request.getStatus())) {
            garage.setStatus(request.getStatus().trim().toUpperCase(Locale.ROOT));
        }

        Garage saved = garageRepository.save(garage);
        recordAudit("GARAGE", String.valueOf(saved.getGarageId()), saved.getGarageName(), "UPDATE",
                "Updated garage details for " + saved.getGarageCode());
        return toAdminGarageDTO(saved);
    }

    @Override
    @Transactional
    public AdminGarageDTO setGarageLockStatus(Integer garageId, boolean locked) {
        Garage garage = garageRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Garage not found with ID: " + garageId));

        garage.setStatus(locked ? STATUS_LOCKED : STATUS_ACTIVE);
        Garage saved = garageRepository.save(garage);

        if (!locked) {
            subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garageId).ifPresent(sub -> {
                if (STATUS_LOCKED.equalsIgnoreCase(sub.getStatus())) {
                    sub.setStatus(STATUS_ACTIVE);
                    subscriptionRepository.save(sub);
                }
            });
        }

        recordAudit("GARAGE", String.valueOf(saved.getGarageId()), saved.getGarageName(),
                locked ? "LOCK_GARAGE" : "UNLOCK_GARAGE",
                locked ? "Locked garage (switched to read-only mode)" : "Unlocked garage (restored active access)");
        return toAdminGarageDTO(saved);
    }

    @Override
    @Transactional
    public void deleteGarage(Integer garageId) {
        Garage garage = garageRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Garage not found with ID: " + garageId));

        long staffCount = userRepository.countByGarage_GarageId(garageId);
        long buildsCount = carBuildRepository.countByGarage_GarageId(garageId);
        long quotesCount = quotationRepository.countByGarage_GarageId(garageId);
        long woCount = workOrderRepository.countByGarage_GarageId(garageId);

        if (staffCount > 0 || buildsCount > 0 || quotesCount > 0 || woCount > 0) {
            throw new ConflictException("Cannot delete garage with existing staff, builds, quotations, or work orders. Please lock the garage instead.");
        }

        List<Subscription> subs = subscriptionRepository.findByGarage_GarageIdOrderByCreatedAtDesc(garageId);
        if (!subs.isEmpty()) {
            subscriptionRepository.deleteAll(subs);
        }
        String name = garage.getGarageName();
        garageRepository.delete(garage);

        recordAudit("GARAGE", String.valueOf(garageId), name, "DELETE", "Deleted garage with no operational history");
    }

    @Override
    @Transactional
    public AdminGarageDTO activateSubscription(Integer garageId, ActivateSubscriptionRequest request) {
        Garage garage = garageRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Garage not found with ID: " + garageId));

        Plan plan = planRepository.findByCodeIgnoreCase(request.getPlanCode().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found: " + request.getPlanCode()));

        String cycle = normalizeBillingCycle(request.getBillingCycle());
        int months = request.getDurationMonths() != null
                ? request.getDurationMonths()
                : (CYCLE_ANNUAL.equals(cycle) ? 12 : 1);

        LocalDateTime now = LocalDateTime.now(VN_ZONE);
        Optional<Subscription> latestOpt = subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garageId);

        boolean isRenewal = false;
        LocalDateTime baseEndStart = now;
        if (Boolean.TRUE.equals(request.getExtendExisting()) && latestOpt.isPresent()) {
            Subscription latest = latestOpt.get();
            boolean samePlan = latest.getPlan() != null && plan.getPlanId().equals(latest.getPlan().getPlanId());
            if (samePlan && STATUS_ACTIVE.equalsIgnoreCase(latest.getStatus())
                    && latest.getEndDate() != null && latest.getEndDate().isAfter(now)) {
                baseEndStart = latest.getEndDate();
                isRenewal = true;
            }
        }

        LocalDateTime newEndDate = baseEndStart.plusMonths(months);
        Subscription newSub = new Subscription(garage, plan, cycle, STATUS_ACTIVE, now, newEndDate);
        subscriptionRepository.save(newSub);

        if (!STATUS_ACTIVE.equalsIgnoreCase(garage.getStatus())) {
            garage.setStatus(STATUS_ACTIVE);
            garageRepository.save(garage);
        }

        String action = isRenewal ? "RENEW_PLAN" : "ACTIVATE_PLAN";
        String detail = String.format("%s %s plan (%s, +%d month(s), expires %s)",
                isRenewal ? "Renewed" : "Activated", plan.getName(), cycle, months, newEndDate.toLocalDate());
        recordAudit("SUBSCRIPTION", String.valueOf(garage.getGarageId()), garage.getGarageName(), action, detail);

        return toAdminGarageDTO(garage);
    }

    // ==================== PLANS ====================

    @Override
    @Transactional(readOnly = true)
    public List<AdminPlanDTO> getAllPlans() {
        List<Plan> plans = planRepository.findAll();
        plans.sort(Comparator.comparing(Plan::getMonthlyPriceVnd, Comparator.nullsLast(Comparator.naturalOrder())));

        Map<Integer, Long> activeCounts = new HashMap<>();
        Map<Integer, Long> trialCounts = new HashMap<>();

        for (Garage garage : garageRepository.findAll()) {
            subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garage.getGarageId())
                    .ifPresent(sub -> {
                        if (sub.getPlan() == null) return;
                        Integer planId = sub.getPlan().getPlanId();
                        boolean garageLocked = isGarageLocked(garage);
                        String eff = garageLocked ? STATUS_LOCKED : sub.getEffectiveStatus();
                        if (STATUS_ACTIVE.equalsIgnoreCase(eff)) {
                            activeCounts.merge(planId, 1L, Long::sum);
                        } else if (STATUS_TRIAL.equalsIgnoreCase(eff)) {
                            trialCounts.merge(planId, 1L, Long::sum);
                        }
                    });
        }

        return plans.stream()
                .map(p -> AdminPlanDTO.fromEntity(
                        p,
                        activeCounts.getOrDefault(p.getPlanId(), 0L),
                        trialCounts.getOrDefault(p.getPlanId(), 0L)))
                .toList();
    }

    @Override
    @Transactional
    public AdminPlanDTO createPlan(AdminPlanRequest request) {
        String code = request.getCode().trim().toUpperCase(Locale.ROOT);
        if (planRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ConflictException("Plan code '" + code + "' already exists");
        }

        Plan plan = new Plan(code, request.getName().trim(), request.getMonthlyPriceVnd(), request.getAnnualPriceVnd());
        applyPlanRequest(plan, request);
        Plan saved = planRepository.save(plan);

        recordAudit("PLAN", String.valueOf(saved.getPlanId()), saved.getName(), "CREATE",
                "Created plan " + saved.getCode() + " (" + saved.getMonthlyPriceVnd() + " VND/month)");
        return AdminPlanDTO.fromEntity(saved, 0L, 0L);
    }

    @Override
    @Transactional
    public AdminPlanDTO updatePlan(Integer planId, AdminPlanRequest request) {
        Plan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription plan not found with ID: " + planId));

        String newCode = request.getCode().trim().toUpperCase(Locale.ROOT);
        if (!newCode.equalsIgnoreCase(plan.getCode()) && planRepository.findByCodeIgnoreCase(newCode).isPresent()) {
            throw new ConflictException("Plan code '" + newCode + "' already exists");
        }
        plan.setCode(newCode);
        plan.setName(request.getName().trim());
        plan.setMonthlyPriceVnd(request.getMonthlyPriceVnd());
        plan.setAnnualPriceVnd(request.getAnnualPriceVnd());
        applyPlanRequest(plan, request);

        Plan saved = planRepository.save(plan);
        recordAudit("PLAN", String.valueOf(saved.getPlanId()), saved.getName(), "UPDATE",
                "Updated plan " + saved.getCode() + " - " + saved.getMonthlyPriceVnd() + " VND/month");
        return getAllPlans().stream()
                .filter(p -> p.getPlanId().equals(saved.getPlanId()))
                .findFirst()
                .orElse(AdminPlanDTO.fromEntity(saved, 0L, 0L));
    }

    // ==================== GLOBAL CARS CATALOG ====================

    @Override
    @Transactional(readOnly = true)
    public List<Car> getAllCars() {
        List<Car> cars = carRepository.findAll();
        cars.sort(Comparator.comparing(Car::getCarId, Comparator.nullsLast(Comparator.naturalOrder())));
        return cars;
    }

    @Override
    @Transactional
    public Car createCar(AdminCarRequest request) {
        String slug = request.getSlug().trim().toLowerCase(Locale.ROOT);
        if (carRepository.existsBySlugIgnoreCase(slug)) {
            throw new ConflictException("Vehicle slug '" + slug + "' already exists");
        }
        Car car = new Car();
        car.setSlug(slug);
        applyCarRequest(car, request);
        Car saved = carRepository.save(car);

        recordAudit("CAR", String.valueOf(saved.getCarId()), saved.getBrand() + " " + saved.getModel(), "CREATE",
                "Added global vehicle slug=" + saved.getSlug() + ", PCD=" + saved.getStockBoltPattern());
        return saved;
    }

    @Override
    @Transactional
    public Car updateCar(Long carId, AdminCarRequest request) {
        Car car = carRepository.findById(carId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found with ID: " + carId));

        String slug = request.getSlug().trim().toLowerCase(Locale.ROOT);
        if (!slug.equalsIgnoreCase(car.getSlug()) && carRepository.existsBySlugIgnoreCase(slug)) {
            throw new ConflictException("Vehicle slug '" + slug + "' already exists");
        }
        car.setSlug(slug);
        applyCarRequest(car, request);
        Car saved = carRepository.save(car);

        recordAudit("CAR", String.valueOf(saved.getCarId()), saved.getBrand() + " " + saved.getModel(), "UPDATE",
                "Updated global vehicle specs for " + saved.getSlug());
        return saved;
    }

    @Override
    @Transactional
    public void deleteCar(Long carId) {
        Car car = carRepository.findById(carId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found with ID: " + carId));

        if (carBuildRepository.existsByCar_CarId(carId)) {
            throw new ConflictException("Cannot delete vehicle referenced by saved 3D builds. Change its status to INACTIVE instead.");
        }

        String name = car.getBrand() + " " + car.getModel();
        carRepository.delete(car);
        recordAudit("CAR", String.valueOf(carId), name, "DELETE", "Deleted vehicle from global catalog");
    }

    // ==================== GLOBAL PARTS CATALOG ====================

    @Override
    @Transactional(readOnly = true)
    public List<Part> getAllParts() {
        List<Part> parts = partRepository.findAll();
        parts.sort(Comparator.comparing(Part::getPartId, Comparator.nullsLast(Comparator.naturalOrder())));
        return parts;
    }

    @Override
    @Transactional
    public Part createPart(AdminPartRequest request) {
        validatePartMandatoryFields(request);
        String sku = request.getSku().trim().toUpperCase(Locale.ROOT);
        if (partRepository.existsBySkuIgnoreCase(sku)) {
            throw new ConflictException("Part SKU '" + sku + "' already exists");
        }
        Part part = new Part();
        part.setSku(sku);
        applyPartRequest(part, request);
        Part saved = partRepository.save(part);

        recordAudit("PART", String.valueOf(saved.getPartId()), saved.getPartName(), "CREATE",
                "Published global part SKU=" + saved.getSku() + " (" + saved.getCategory() + ")");
        return saved;
    }

    @Override
    @Transactional
    public Part updatePart(Long partId, AdminPartRequest request) {
        validatePartMandatoryFields(request);
        Part part = partRepository.findById(partId)
                .orElseThrow(() -> new ResourceNotFoundException("Part not found with ID: " + partId));

        String sku = request.getSku().trim().toUpperCase(Locale.ROOT);
        if (!sku.equalsIgnoreCase(part.getSku()) && partRepository.existsBySkuIgnoreCase(sku)) {
            throw new ConflictException("Part SKU '" + sku + "' already exists");
        }
        part.setSku(sku);
        applyPartRequest(part, request);
        Part saved = partRepository.save(part);

        recordAudit("PART", String.valueOf(saved.getPartId()), saved.getPartName(), "UPDATE",
                "Updated global part SKU=" + saved.getSku());
        return saved;
    }

    @Override
    @Transactional
    public void deletePart(Long partId) {
        Part part = partRepository.findById(partId)
                .orElseThrow(() -> new ResourceNotFoundException("Part not found with ID: " + partId));

        if (quotationItemRepository.existsByPart_PartId(partId)) {
            throw new ConflictException("Cannot delete part referenced by existing garage quotations.");
        }

        String name = part.getPartName() + " (" + part.getSku() + ")";
        partRepository.delete(part);
        recordAudit("PART", String.valueOf(partId), name, "DELETE", "Deleted part from global catalog");
    }

    // ==================== PLATFORM METRICS & AUDIT LOGS ====================

    @Override
    @Transactional(readOnly = true)
    public AdminPlatformMetricsDTO getPlatformMetrics() {
        List<Garage> garages = garageRepository.findAll();
        List<Plan> plans = planRepository.findAll();
        plans.sort(Comparator.comparing(Plan::getMonthlyPriceVnd, Comparator.nullsLast(Comparator.naturalOrder())));

        long activeGarages = 0;
        long trialGarages = 0;
        long expiringSoonGarages = 0;
        long expiredGarages = 0;
        long lockedGarages = 0;
        long mrrVnd = 0;

        Map<Integer, Long> activePerPlan = new HashMap<>();
        Map<Integer, Long> trialPerPlan = new HashMap<>();
        Map<Integer, Long> mrrPerPlan = new HashMap<>();
        List<AdminGarageDTO> attentionGarages = new ArrayList<>();

        for (Garage garage : garages) {
            AdminGarageDTO dto = toAdminGarageDTO(garage);
            SubscriptionInfoDTO sub = dto.getSubscription();
            boolean locked = isGarageLocked(garage);

            if (locked) {
                lockedGarages++;
                attentionGarages.add(dto);
                continue;
            }
            if (sub == null) {
                expiredGarages++;
                attentionGarages.add(dto);
                continue;
            }

            String eff = sub.getEffectiveStatus();
            if (STATUS_ACTIVE.equalsIgnoreCase(eff)) {
                activeGarages++;
                long monthlyContribution = computeMonthlyContribution(sub);
                mrrVnd += monthlyContribution;

                Plan matchedPlan = plans.stream()
                        .filter(p -> p.getCode().equalsIgnoreCase(sub.getPlanCode()))
                        .findFirst()
                        .orElse(null);
                if (matchedPlan != null) {
                    activePerPlan.merge(matchedPlan.getPlanId(), 1L, Long::sum);
                    mrrPerPlan.merge(matchedPlan.getPlanId(), monthlyContribution, Long::sum);
                }

                if (sub.getDaysRemaining() <= 7) {
                    expiringSoonGarages++;
                    attentionGarages.add(dto);
                }
            } else if (STATUS_TRIAL.equalsIgnoreCase(eff)) {
                trialGarages++;
                Plan matchedPlan = plans.stream()
                        .filter(p -> p.getCode().equalsIgnoreCase(sub.getPlanCode()))
                        .findFirst()
                        .orElse(null);
                if (matchedPlan != null) {
                    trialPerPlan.merge(matchedPlan.getPlanId(), 1L, Long::sum);
                }
                if (sub.getDaysRemaining() <= 7) {
                    expiringSoonGarages++;
                    attentionGarages.add(dto);
                }
            } else {
                expiredGarages++;
                attentionGarages.add(dto);
            }
        }

        attentionGarages.sort(Comparator.comparingLong(g ->
                g.getSubscription() != null ? g.getSubscription().getDaysRemaining() : -1L));

        long totalWithLifecycle = activeGarages + trialGarages + expiredGarages + lockedGarages;
        double conversionRate = totalWithLifecycle == 0
                ? 0.0
                : Math.round((activeGarages * 1000.0) / totalWithLifecycle) / 10.0;

        List<AdminPlatformMetricsDTO.PlanBreakdownItem> breakdown = plans.stream()
                .map(p -> new AdminPlatformMetricsDTO.PlanBreakdownItem(
                        p.getCode(),
                        p.getName(),
                        p.getMonthlyPriceVnd(),
                        activePerPlan.getOrDefault(p.getPlanId(), 0L),
                        trialPerPlan.getOrDefault(p.getPlanId(), 0L),
                        mrrPerPlan.getOrDefault(p.getPlanId(), 0L)
                ))
                .toList();

        List<Car> allCars = carRepository.findAll();
        List<Part> allParts = partRepository.findAll();

        AdminPlatformMetricsDTO metrics = new AdminPlatformMetricsDTO();
        metrics.setTotalGarages(garages.size());
        metrics.setActiveGarages(activeGarages);
        metrics.setTrialGarages(trialGarages);
        metrics.setExpiringSoonGarages(expiringSoonGarages);
        metrics.setExpiredGarages(expiredGarages);
        metrics.setLockedGarages(lockedGarages);
        metrics.setEstimatedMonthlyRevenueVnd(mrrVnd);
        metrics.setEstimatedAnnualRevenueVnd(mrrVnd * 12L);
        metrics.setTrialConversionRate(conversionRate);
        metrics.setTotalPlans(plans.size());
        metrics.setTotalCars(allCars.size());
        metrics.setCarsReadyFor3d(allCars.stream().filter(c -> "READY_FOR_3D".equalsIgnoreCase(c.getStatus())).count());
        metrics.setTotalParts(allParts.size());
        metrics.setPartsWith3dModel(allParts.stream().filter(p -> !isBlank(p.getAssetUrl())).count());
        metrics.setTotalUsers(userRepository.count());
        metrics.setTotalBuilds(carBuildRepository.count());
        metrics.setTotalQuotations(quotationRepository.count());
        metrics.setTotalWorkOrders(workOrderRepository.count());
        metrics.setPlanBreakdown(breakdown);
        metrics.setExpiringGarages(attentionGarages);
        return metrics;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDTO> getAuditLogs(String entityType) {
        List<AuditLog> logs = isBlank(entityType)
                ? auditLogRepository.findTop100ByOrderByCreatedAtDesc()
                : auditLogRepository.findTop100ByEntityTypeIgnoreCaseOrderByCreatedAtDesc(entityType.trim());
        return logs.stream().map(AuditLogDTO::fromEntity).toList();
    }

    // ==================== HELPERS ====================

    private AdminGarageDTO toAdminGarageDTO(Garage g) {
        Integer gid = g.getGarageId();
        long staffCount = userRepository.countByGarage_GarageId(gid);
        long buildsCount = carBuildRepository.countByGarage_GarageId(gid);
        long quotationsCount = quotationRepository.countByGarage_GarageId(gid);
        long workOrdersCount = workOrderRepository.countByGarage_GarageId(gid);
        SubscriptionInfoDTO subInfo = subscriptionService.getSubscriptionInfo(gid);
        return AdminGarageDTO.fromEntity(g, staffCount, buildsCount, quotationsCount, workOrdersCount, subInfo);
    }

    private long computeMonthlyContribution(SubscriptionInfoDTO sub) {
        if (sub == null || sub.getPlanCode() == null) return 0L;
        Optional<Plan> planOpt = planRepository.findByCodeIgnoreCase(sub.getPlanCode());
        if (planOpt.isEmpty()) return 0L;
        Plan p = planOpt.get();
        if (CYCLE_ANNUAL.equalsIgnoreCase(sub.getBillingCycle()) && p.getAnnualPriceVnd() != null) {
            return p.getAnnualPriceVnd() / 12L;
        }
        return p.getMonthlyPriceVnd() != null ? p.getMonthlyPriceVnd() : 0L;
    }

    private void applyPlanRequest(Plan plan, AdminPlanRequest req) {
        plan.setMaxUsers(req.getMaxUsers());
        plan.setMaxBays(req.getMaxBays());
        plan.setMaxBuilds(req.getMaxBuilds());
        plan.setCrmLevel(isBlank(req.getCrmLevel()) ? "BASIC" : req.getCrmLevel().trim().toUpperCase(Locale.ROOT));
        plan.setWhiteLabelLogo(Boolean.TRUE.equals(req.getWhiteLabelLogo()));
        plan.setWhiteLabelColor(Boolean.TRUE.equals(req.getWhiteLabelColor()));
        plan.setHidePlatformBrand(Boolean.TRUE.equals(req.getHidePlatformBrand()));
        plan.setExportImage(Boolean.TRUE.equals(req.getExportImage()));
        plan.setExportVideo360(Boolean.TRUE.equals(req.getExportVideo360()));
        plan.setActive(req.getActive() == null || Boolean.TRUE.equals(req.getActive()));
    }

    private void applyCarRequest(Car car, AdminCarRequest req) {
        car.setBrand(req.getBrand().trim());
        car.setModel(req.getModel().trim());
        car.setYearManufactured(req.getYearManufactured().trim());
        car.setBodyType(req.getBodyType().trim());
        car.setTagline(trimOrNull(req.getTagline()));
        car.setStockBoltPattern(req.getStockBoltPattern().trim());
        car.setStockWheelSizeInch(req.getStockWheelSizeInch());
        car.setStockWheelWidthInch(req.getStockWheelWidthInch() != null ? req.getStockWheelWidthInch() : new BigDecimal("9.0"));
        car.setStockOffsetEt(req.getStockOffsetEt() != null ? req.getStockOffsetEt() : 45);
        car.setStockCenterBoreMm(req.getStockCenterBoreMm() != null ? req.getStockCenterBoreMm() : new BigDecimal("67.1"));
        car.setStockBrakeDiscMm(req.getStockBrakeDiscMm() != null ? req.getStockBrakeDiscMm() : 380);
        car.setCurbWeightKg(req.getCurbWeightKg());
        car.setHorsepower(req.getHorsepower());
        car.setPriceUsd(req.getPriceUsd());
        car.setBadge(trimOrNull(req.getBadge()));
        car.setAccentColor(isBlank(req.getAccentColor()) ? "#E60012" : req.getAccentColor().trim());
        car.setDefaultBodyColor(isBlank(req.getDefaultBodyColor()) ? "#CC0000" : req.getDefaultBodyColor().trim());
        car.setDefaultRimColor(isBlank(req.getDefaultRimColor()) ? "#CCCCCC" : req.getDefaultRimColor().trim());
        car.setDefaultGlassColor(isBlank(req.getDefaultGlassColor()) ? "#C8D8F0" : req.getDefaultGlassColor().trim());
        car.setModel3dPath(req.getModel3dPath().trim());
        car.setStatus(isBlank(req.getStatus()) ? "READY_FOR_3D" : req.getStatus().trim().toUpperCase(Locale.ROOT));
        car.setSpecsJson(trimOrNull(req.getSpecsJson()));
        car.setDataSource(trimOrNull(req.getDataSource()));
        car.setUpdatedBy(resolveActorUsername());
        car.setUpdatedAt(LocalDateTime.now(VN_ZONE));
    }

    private void validatePartMandatoryFields(AdminPartRequest req) {
        if (isBlank(req.getCategory()) || isBlank(req.getSpecifications()) || isBlank(req.getCompatibleVehicles())) {
            throw new BadRequestException("Cannot publish part without mandatory fields: category, specifications, and compatible vehicles");
        }
    }

    private void applyPartRequest(Part part, AdminPartRequest req) {
        part.setPartName(req.getPartName().trim());
        part.setCategory(req.getCategory().trim());
        part.setBrand(req.getBrand().trim());
        part.setSpecifications(req.getSpecifications().trim());
        part.setCompatibleVehicles(req.getCompatibleVehicles().trim());
        part.setPriceVnd(req.getPriceVnd());
        part.setStockQuantity(req.getStockQuantity() != null ? req.getStockQuantity() : 10);
        part.setLegalComplianceStatus(isBlank(req.getLegalComplianceStatus()) ? "PASS" : req.getLegalComplianceStatus().trim().toUpperCase(Locale.ROOT));
        part.setImageUrl(trimOrNull(req.getImageUrl()));
        part.setAssetUrl(trimOrNull(req.getAssetUrl()));
        part.setMaterial(trimOrNull(req.getMaterial()));
        part.setBadge(trimOrNull(req.getBadge()));
        part.setRating(req.getRating() != null ? req.getRating() : new BigDecimal("4.90"));
        part.setBoltPattern(trimOrNull(req.getBoltPattern()));
        part.setWheelDiameterInch(req.getWheelDiameterInch());
        part.setWheelWidthInch(req.getWheelWidthInch());
        part.setOffsetEt(req.getOffsetEt());
        part.setCenterBoreMm(req.getCenterBoreMm());
        part.setMinWheelDiameterInch(req.getMinWheelDiameterInch());
        part.setBrakeDiscDiameterMm(req.getBrakeDiscDiameterMm());
        part.setDataSource(trimOrNull(req.getDataSource()));
        part.setUpdatedBy(resolveActorUsername());
        part.setUpdatedAt(LocalDateTime.now(VN_ZONE));
    }

    private void recordAudit(String entityType, String entityId, String entityName, String action, String details) {
        UserPrincipal actor = SecurityUtils.getCurrentUser();
        Long actorId = actor != null ? actor.getUserId() : null;
        String actorUsername = actor != null ? actor.getUsername() : "system";
        auditLogRepository.save(new AuditLog(entityType, entityId, entityName, action, actorId, actorUsername, details));
    }

    private String resolveActorUsername() {
        UserPrincipal actor = SecurityUtils.getCurrentUser();
        return actor != null ? actor.getUsername() : "admin";
    }

    private boolean isGarageLocked(Garage g) {
        return STATUS_LOCKED.equalsIgnoreCase(g.getStatus()) || "INACTIVE".equalsIgnoreCase(g.getStatus());
    }

    private String normalizeBillingCycle(String cycle) {
        if ("ANNUAL".equalsIgnoreCase(cycle) || "YEARLY".equalsIgnoreCase(cycle)) {
            return CYCLE_ANNUAL;
        }
        return CYCLE_MONTHLY;
    }

    private String normalizeCode(String raw) {
        if (isBlank(raw)) return null;
        return raw.trim().toUpperCase(Locale.ROOT);
    }

    private String generateUniqueGarageCode() {
        String candidate;
        do {
            candidate = "GARAGE-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        } while (garageRepository.existsByGarageCodeIgnoreCase(candidate));
        return candidate;
    }

    private String generateUniqueReferralCode() {
        return "VT-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
    }

    private boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }

    private String trimOrNull(String val) {
        return isBlank(val) ? null : val.trim();
    }
}

