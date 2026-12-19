package com.virtualtune.config;

import com.virtualtune.dto.GarageBrandingDTO;
import com.virtualtune.model.Car;
import com.virtualtune.model.Garage;
import com.virtualtune.model.Part;
import com.virtualtune.model.Permission;
import com.virtualtune.model.Plan;
import com.virtualtune.model.Quotation;
import com.virtualtune.model.QuotationItem;
import com.virtualtune.model.Role;
import com.virtualtune.model.Subscription;
import com.virtualtune.model.User;
import com.virtualtune.model.WorkOrder;
import com.virtualtune.repository.CarRepository;
import com.virtualtune.repository.GarageRepository;
import com.virtualtune.repository.PartRepository;
import com.virtualtune.repository.PermissionRepository;
import com.virtualtune.repository.PlanRepository;
import com.virtualtune.repository.QuotationRepository;
import com.virtualtune.repository.RoleRepository;
import com.virtualtune.repository.SubscriptionRepository;
import com.virtualtune.repository.UserRepository;
import com.virtualtune.repository.WorkOrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final ZoneId APP_ZONE = ZoneId.systemDefault();

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_PASS = "PASS";
    private static final String STATUS_READY_FOR_3D = "READY_FOR_3D";
    private static final String DEFAULT_PASSWORD = "password123";

    private static final String USER_ADMIN = "admin";
    private static final String USER_ADMIN_GARAGE = "admin_garage";
    private static final String USER_TECH_LEAD = "tech_lead";
    private static final String USER_TECH_JUNIOR = "tech_junior";
    private static final String USER_SALES_STAFF = "sales_staff";
    private static final String USER_OWNER_STARTER = "owner_starter";
    private static final String USER_OWNER_BUSINESS = "owner_business";

    private static final String ROLE_NAME_ADMIN = "System Administrator";

    private static final String PERM_VIEW_DASHBOARD = "VIEW_DASHBOARD";
    private static final String PERM_DISPATCH_BAY = "DISPATCH_BAY";
    private static final String PERM_EXECUTE_WORK_ORDER = "EXECUTE_WORK_ORDER";
    private static final String PERM_VALIDATE_FITMENT = "VALIDATE_FITMENT";
    private static final String PERM_CUSTOMIZE_3D = "CUSTOMIZE_3D";
    private static final String PERM_REQUEST_QUOTE = "REQUEST_QUOTE";
    private static final String PERM_VIEW_WARRANTY = "VIEW_WARRANTY";

    private static final String CAT_WHEELS_RIMS = "Wheels & Rims";
    private static final String CAT_CARBON_AERO = "Carbon Aero Kits";
    private static final String CAT_REAR_SPOILERS = "Rear Spoilers";
    private static final String BRAND_BBS_GERMANY = "BBS Germany";
    private static final String BRAND_TRACK_AERO = "Track Aerodynamics";
    private static final String BRAND_BMW_MP = "BMW M Performance";
    private static final String IMG_BBS_FIR = "/images/bbs-fi-r-wheel.jpg";
    private static final String IMG_CARBON_AERO = "/images/carbon-aero-package.jpg";

    private static final String SKU_BBS_FIR = "BBS-FIR-992-TITAN";
    private static final String SKU_RAYS_TE37 = "RAYS-TE37-ULTRA-20";
    private static final String SKU_WORK_VSXX = "WORK-VSXX-19-F458";
    private static final String SKU_GEN_GTWING = "GEN-GTWING-F458";
    private static final String SKU_CARB_AERO = "CARB-AERO-F458";
    private static final String SKU_AKR_TITAN = "AKR-EVO-TITAN-992";
    private static final String SKU_KW_V4 = "KW-35271842-V4CS";
    private static final String SKU_BREMBO_GT = "BRM-1N1.9042A2";
    private static final String SKU_VORSTEINER = "VOR-CF-AERO-992";
    private static final String SKU_BBS_CHR = "BBS-CHR-F30-5X120";
    private static final String SKU_MP_DUCKTAIL = "MP-DUCKTAIL-F30";

    private static final String COMPAT_F458 = "Ferrari 458 Italia, Ferrari 458 Spider";
    private static final String PCD_5X114_3 = "5x114.3";
    private static final String PCD_5X112 = "5x112";
    private static final String BODY_SUPERCAR_COUPE = "Supercar Coupé";
    private static final String COLOR_SILVER = "#CCCCCC";
    private static final String COLOR_DARK = "#1A1A1A";
    private static final String COLOR_GLASS_CLEAR = "#C8D8F0";
    private static final BigDecimal WHEEL_DIAM_20 = new BigDecimal("20.0");
    private static final BigDecimal WHEEL_DIAM_19 = new BigDecimal("19.0");

    private static final Set<String> TECH_PERMISSION_CODES = Set.of(
            PERM_VIEW_DASHBOARD,
            PERM_DISPATCH_BAY,
            PERM_EXECUTE_WORK_ORDER,
            PERM_VALIDATE_FITMENT,
            PERM_CUSTOMIZE_3D,
            PERM_VIEW_WARRANTY
    );
    private static final Set<String> STAFF_PERMISSION_CODES = Set.of(
            PERM_EXECUTE_WORK_ORDER,
            PERM_VALIDATE_FITMENT,
            PERM_CUSTOMIZE_3D,
            PERM_REQUEST_QUOTE
    );
    private static final Set<String> GUEST_PERMISSION_CODES = Set.of(
            PERM_CUSTOMIZE_3D
    );

    private record SeedUserSpec(
            String username,
            String fullName,
            String email,
            String phone,
            Role role,
            Garage garage,
            String avatarUrl,
            String workGroup
    ) {}

    private record StockWheelSpec(BigDecimal widthInch, int offsetEt, BigDecimal centerBoreMm, int brakeDiscMm) {}

    private static final Map<String, StockWheelSpec> STOCK_WHEEL_SPECS = Map.of(
            "ferrari-458", new StockWheelSpec(new BigDecimal("9.0"), 45, new BigDecimal("67.1"), 398),
            "lamborghini-aventador", new StockWheelSpec(new BigDecimal("9.0"), 35, new BigDecimal("66.6"), 400),
            "porsche-gt3", new StockWheelSpec(new BigDecimal("10.0"), 45, new BigDecimal("71.6"), 408),
            "mclaren-720s", new StockWheelSpec(new BigDecimal("9.0"), 38, new BigDecimal("66.6"), 390),
            "nissan-gtr", new StockWheelSpec(new BigDecimal("10.0"), 41, new BigDecimal("66.1"), 390),
            "bmw-m4-csl", new StockWheelSpec(new BigDecimal("9.5"), 20, new BigDecimal("66.6"), 380),
            "bmw-320i-f30", new StockWheelSpec(new BigDecimal("8.0"), 34, new BigDecimal("72.6"), 312)
    );

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final GarageRepository garageRepository;
    private final PartRepository partRepository;
    private final CarRepository carRepository;
    private final PermissionRepository permissionRepository;
    private final QuotationRepository quotationRepository;
    private final WorkOrderRepository workOrderRepository;
    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           RoleRepository roleRepository,
                           GarageRepository garageRepository,
                           PartRepository partRepository,
                           CarRepository carRepository,
                           PermissionRepository permissionRepository,
                           QuotationRepository quotationRepository,
                           WorkOrderRepository workOrderRepository,
                           PlanRepository planRepository,
                           SubscriptionRepository subscriptionRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.garageRepository = garageRepository;
        this.partRepository = partRepository;
        this.carRepository = carRepository;
        this.permissionRepository = permissionRepository;
        this.quotationRepository = quotationRepository;
        this.workOrderRepository = workOrderRepository;
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        try {
            seedDatabase();
            syncOfficialParts();
            seedCars();
            syncTestAccounts();
            seedQuotationsAndWorkOrders();
        } catch (Exception e) {
            log.warn("DataInitializer notice: {}", e.getMessage());
        }
    }

    private void seedDatabase() {
        ensurePlans();
        Garage garage = ensureDefaultGarage();
        ensureDefaultSubscription(garage);

        List<Permission> allPerms = ensurePermissions();
        Set<Permission> allPermSet = new HashSet<>(allPerms);
        Set<Permission> techPermSet = filterPermissions(allPerms, TECH_PERMISSION_CODES);
        Set<Permission> staffPermSet = filterPermissions(allPerms, STAFF_PERMISSION_CODES);
        Set<Permission> guestPermSet = filterPermissions(allPerms, GUEST_PERMISSION_CODES);

        Role adminRole = ensureRole("ADMIN", ROLE_NAME_ADMIN, "Full system access, audit, security and multi-tenant management", "#EF4444", allPermSet);
        Role garageOwnerRole = ensureRole("GARAGE_OWNER", "Garage Owner (B2B)", "Executive management, bay dispatch, quotation approvals, team administration", "#6091C3", allPermSet);
        Role techLeadRole = ensureRole("LEAD_TECHNICIAN", "Master Technician", "Work order execution, kinematic alignment, 3D CAD fitment & tolerance appraisal", "#10B981", techPermSet);
        Role staffRole = ensureRole("STAFF", "Sales & Technician Staff", "3D consultation, CRM, quotation drafting within limit, work order updates", "#10B981", staffPermSet);
        Role guestRole = ensureRole("GUEST", "Guest Viewer", "View shared 3D build links without login", "#F59E0B", guestPermSet);

        String defaultBcrypt = passwordEncoder.encode(DEFAULT_PASSWORD);
        ensureDefaultUser(new SeedUserSpec(USER_ADMIN, ROLE_NAME_ADMIN, "admin@virtualtune.com", "+84 901 000 001", adminRole, garage, "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150", null), defaultBcrypt);
        ensureDefaultUser(new SeedUserSpec(USER_ADMIN_GARAGE, "Tuan Tran", "tuan.tran@autotune-saigon.vn", "+84 908 112 345", garageOwnerRole, garage, "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150", null), defaultBcrypt);
        ensureDefaultUser(new SeedUserSpec(USER_TECH_LEAD, "Long Nguyen", "long.tech@autotune-saigon.vn", "+84 912 345 678", techLeadRole, garage, "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150", "TECHNICIAN"), defaultBcrypt);
        ensureDefaultUser(new SeedUserSpec(USER_TECH_JUNIOR, "Duc Vu", "duc.vu@autotune-saigon.vn", "+84 933 889 900", staffRole, garage, "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150", "TECHNICIAN"), defaultBcrypt);
        ensureDefaultUser(new SeedUserSpec(USER_SALES_STAFF, "Minh Le", "minh.sales@autotune-saigon.vn", "+84 944 556 677", staffRole, garage, "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150", "SALES"), defaultBcrypt);
        seedTierDemoGaragesAndOwners(garageOwnerRole, defaultBcrypt);

        ensureInitialParts();
    }

    private void ensurePlans() {
        if (planRepository.count() > 0) {
            return;
        }
        planRepository.saveAll(List.of(
                new Plan("STARTER", "Starter", 499000L, 4990000L)
                        .withQuotas(5, 2, 50, "BASIC")
                        .withFeatures(true, false, false, true, false),
                new Plan("PRO", "Pro", 899000L, 8990000L)
                        .withQuotas(15, 6, 500, "FULL")
                        .withFeatures(true, true, false, true, true),
                new Plan("BUSINESS", "Business", 1490000L, 14900000L)
                        .withQuotas(null, null, null, "FULL")
                        .withFeatures(true, true, true, true, true)
        ));
    }

    private Garage ensureDefaultGarage() {
        if (garageRepository.count() == 0) {
            Garage g = new Garage(
                    "GARAGE-SGN-01",
                    "AutoTune Saigon Performance Hub",
                    "12 Sala Boulevard, An Loi Dong, Thu Duc City",
                    "Ho Chi Minh City",
                    "+84 28 3888 9999",
                    "contact@autotune-saigon.vn"
            );
            g.setTotalBays(4);
            g.setActiveBays(3);
            g.setMonthlyRevenueVnd(845000000L);
            g.setFitmentAccuracyRate(new BigDecimal("99.98"));
            g.setRating(new BigDecimal("4.95"));
            g.setStatus(STATUS_ACTIVE);
            g.setLogoUrl("/images/logo.jpg");
            g.setPrimaryColor("#0213B2");
            g.setHidePlatformBrand(false);
            g.setWorkingHours("Mon - Sat · 08:30 - 18:30");
            g.setWebsite("https://autotune-saigon.vn");
            g.setDescription("TÜV-aligned 3D CAD customization hub specializing in exotic aerodynamics, forged wheel fitment, and motorsport braking systems.");
            g.setServices(GarageBrandingDTO.serializeServices(List.of(
                    "Body Modification & Carbon Aero",
                    "Forged Wheels & Kinematic Fitment",
                    "Big Brake Kit & Coilover Suspension",
                    "Matte PPF Wrap & Ceramic Protection"
            )));
            g.setReferralCode("VT-SGN01");
            return garageRepository.save(g);
        }
        Garage existing = garageRepository.findAll().get(0);
        if (existing.getServices() == null || existing.getServices().isBlank()) {
            existing.setWorkingHours("Mon - Sat · 08:30 - 18:30");
            existing.setWebsite("https://autotune-saigon.vn");
            existing.setDescription("TÜV-aligned 3D CAD customization hub specializing in exotic aerodynamics, forged wheel fitment, and motorsport braking systems.");
            existing.setServices(GarageBrandingDTO.serializeServices(List.of(
                    "Body Modification & Carbon Aero",
                    "Forged Wheels & Kinematic Fitment",
                    "Big Brake Kit & Coilover Suspension",
                    "Matte PPF Wrap & Ceramic Protection"
            )));
            existing = garageRepository.save(existing);
        }
        return existing;
    }

    private void seedTierDemoGaragesAndOwners(Role garageOwnerRole, String defaultBcrypt) {
        Garage starterGarage = garageRepository.findByGarageCode("GARAGE-HN-02").orElseGet(() -> {
            Garage g = new Garage(
                    "GARAGE-HN-02",
                    "Hanoi Apex Tuning",
                    "88 Le Van Luong, Thanh Xuan District",
                    "Hanoi",
                    "+84 24 3999 8888",
                    "contact@hanoiapex.vn"
            );
            g.setTotalBays(2);
            g.setActiveBays(2);
            g.setMonthlyRevenueVnd(310000000L);
            g.setFitmentAccuracyRate(new BigDecimal("99.40"));
            g.setRating(new BigDecimal("4.85"));
            g.setStatus(STATUS_ACTIVE);
            g.setLogoUrl("/images/logo.jpg");
            g.setPrimaryColor("#0213B2");
            g.setHidePlatformBrand(false);
            g.setWorkingHours("Mon - Sat · 09:00 - 18:00");
            g.setDescription("Performance exhaust, street wheel fitment, and street coilover workshop.");
            g.setServices(GarageBrandingDTO.serializeServices(List.of(
                    "Street Wheel & Tire Fitment",
                    "Titanium Exhaust Installation",
                    "Coilover & Alignment Setup"
            )));
            g.setReferralCode("VT-HN02");
            return garageRepository.save(g);
        });
        ensureGaragePlanSubscription(starterGarage, "STARTER", "ACTIVE", 30);
        ensureDefaultUser(new SeedUserSpec(USER_OWNER_STARTER, "Minh Pham", "owner.starter@hanoiapex.vn", "+84 911 222 333", garageOwnerRole, starterGarage, "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150", null), defaultBcrypt);

        Garage businessGarage = garageRepository.findByGarageCode("GARAGE-DN-03").orElseGet(() -> {
            Garage g = new Garage(
                    "GARAGE-DN-03",
                    "Danang Carbon Lab",
                    "45 Nguyen Van Linh, Hai Chau District",
                    "Da Nang",
                    "+84 236 3777 666",
                    "studio@danangcarbon.vn"
            );
            g.setTotalBays(8);
            g.setActiveBays(6);
            g.setMonthlyRevenueVnd(1450000000L);
            g.setFitmentAccuracyRate(new BigDecimal("99.99"));
            g.setRating(new BigDecimal("4.98"));
            g.setStatus(STATUS_ACTIVE);
            g.setLogoUrl("/images/logo.jpg");
            g.setPrimaryColor("#B91C1C");
            g.setHidePlatformBrand(true);
            g.setWorkingHours("Mon - Sun · 08:00 - 19:30");
            g.setWebsite("https://danangcarbon.vn");
            g.setDescription("Enterprise bespoke supercar carbon studio with white-label 3D consultation lounges.");
            g.setServices(GarageBrandingDTO.serializeServices(List.of(
                    "Dry Carbon Widebody & Aero",
                    "Carbon Ceramic Brake Upgrades",
                    "Track Telemetry & Stance Calibration",
                    "Stealth Matte PPF & Detailing"
            )));
            g.setReferralCode("VT-DN03");
            return garageRepository.save(g);
        });
        ensureGaragePlanSubscription(businessGarage, "BUSINESS", "ACTIVE", 30);
        ensureDefaultUser(new SeedUserSpec(USER_OWNER_BUSINESS, "Khoa Vo", "owner.business@danangcarbon.vn", "+84 905 555 888", garageOwnerRole, businessGarage, "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150", null), defaultBcrypt);
    }

    private void ensureGaragePlanSubscription(Garage garage, String planCode, String status, int durationDays) {
        if (garage == null) return;
        if (subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garage.getGarageId()).isPresent()) {
            return;
        }
        planRepository.findByCodeIgnoreCase(planCode).ifPresent(plan -> {
            LocalDateTime now = LocalDateTime.now(APP_ZONE);
            subscriptionRepository.save(new Subscription(garage, plan, "MONTHLY", status, now, now.plusDays(durationDays)));
        });
    }

    private void ensureDefaultSubscription(Garage garage) {
        if (garage == null) return;
        if (subscriptionRepository.findTopByGarage_GarageIdOrderByCreatedAtDesc(garage.getGarageId()).isPresent()) {
            return;
        }
        Plan proPlan = planRepository.findByCodeIgnoreCase("PRO")
                .orElseGet(() -> planRepository.findAll().stream().findFirst().orElse(null));
        if (proPlan == null) return;
        LocalDateTime now = LocalDateTime.now(APP_ZONE);
        subscriptionRepository.save(new Subscription(garage, proPlan, "MONTHLY", "TRIAL", now, now.plusDays(14)));
    }

    private List<Permission> ensurePermissions() {
        if (permissionRepository.count() == 0) {
            List<Permission> defaults = List.of(
                    new Permission(null, PERM_VIEW_DASHBOARD, "Executive Operations Dashboard", "DASHBOARD"),
                    new Permission(null, "MANAGE_FINANCE", "Financial & Revenue Management", "FINANCE"),
                    new Permission(null, PERM_DISPATCH_BAY, "Service Bay Dispatch & Scheduling", "WORK_ORDER"),
                    new Permission(null, "MANAGE_TEAM", "Staff & User Administration", "ACCOUNTS"),
                    new Permission(null, PERM_EXECUTE_WORK_ORDER, "Work Order Execution & Updates", "WORK_ORDER"),
                    new Permission(null, PERM_VALIDATE_FITMENT, "Fitment Tolerance Verification", "FITMENT"),
                    new Permission(null, PERM_CUSTOMIZE_3D, "3D CAD Studio Configurator", "STUDIO"),
                    new Permission(null, PERM_REQUEST_QUOTE, "Commercial Quotation Request", "QUOTATION"),
                    new Permission(null, PERM_VIEW_WARRANTY, "Digital Warranty Passport", "WARRANTY")
            );
            permissionRepository.saveAll(defaults);
        }
        return permissionRepository.findAll();
    }

    private Set<Permission> filterPermissions(List<Permission> allPerms, Set<String> allowedCodes) {
        return allPerms.stream()
                .filter(p -> allowedCodes.contains(p.getPermissionCode()))
                .collect(Collectors.toSet());
    }

    private Role ensureRole(String roleCode,
                            String roleName,
                            String description,
                            String colorHex,
                            Set<Permission> permissions) {
        return roleRepository.findByRoleCode(roleCode)
                .orElseGet(() -> {
                    Role r = new Role(null, roleCode, roleName, description, colorHex);
                    r.setPermissions(permissions);
                    return roleRepository.save(r);
                });
    }

    private void ensureDefaultUser(SeedUserSpec spec, String passwordHash) {
        if (userRepository.findByUsername(spec.username()).isEmpty()
                && !userRepository.existsByEmailIgnoreCase(spec.email())) {
            User u = new User(
                    null, spec.username(), passwordHash, spec.fullName(), spec.email(),
                    spec.phone(), spec.role(), spec.garage(), spec.avatarUrl(), STATUS_ACTIVE
            );
            u.setWorkGroup(spec.workGroup());
            userRepository.save(u);
        }
    }

    private void ensureInitialParts() {
        if (partRepository.count() > 0) {
            return;
        }
        partRepository.saveAll(List.of(
                new Part(null, SKU_BBS_FIR, "BBS FI-R Forged Monoblock Wheel Set 20\"/21\"", CAT_WHEELS_RIMS, BRAND_BBS_GERMANY, "Ultra-lightweight aerospace forged aluminum • PCD 5x112 / ET35 • 7.8 kg/wheel", 215000000L, 8, STATUS_PASS, IMG_BBS_FIR, "Porsche 911 GT3 (992), BMW M3/M4 (G80/G82)", new BigDecimal("4.90"), "HOT / BESTSELLER"),
                new Part(null, SKU_RAYS_TE37, "Volk Racing TE37 Ultra M-Spec Forged 20\"", CAT_WHEELS_RIMS, "Rays Japan", "Motorsport-grade forged monoblock • PCD 5x114.3 • Bronze Anodized finish", 185000000L, 6, STATUS_PASS, "/images/rays-te37-ultra.jpg", "Ferrari 458, Nissan GT-R R35, Honda Civic Type R", new BigDecimal("5.00"), "TRACK LEGEND"),
                new Part(null, SKU_AKR_TITAN, "Akrapovič Evolution Line Titanium Exhaust System", "Exhaust Systems", "Akrapovič", "Full Titanium construction • Bluetooth active flap control • -11.4 kg weight savings", 185000000L, 3, STATUS_PASS, "/images/akrapovic-evolution-line.jpg", "Porsche 992 GT3 / GT3 RS, Carrera S", new BigDecimal("4.95"), "SIGNATURE SOUND"),
                new Part(null, SKU_KW_V4, "KW Suspensions V4 Clubsport 3-Way Coilover Kit", "Coilovers & Shocks", "KW Automotive", "16-click rebound & independent high/low speed compression • Uniball camber plates", 123000000L, 4, STATUS_PASS, "/images/kw-v4-clubsport.jpg", "BMW M4, Porsche 911 GT3, McLaren 720S", new BigDecimal("4.85"), "TRACK READY"),
                new Part(null, SKU_BREMBO_GT, "Brembo GT-S 6-Piston Big Brake Kit 380x34mm", "Brake Systems", "Brembo Racing", "Radial monoblock caliper • 2-piece Type 3 slotted disc • 800°C thermal endurance", 96250000L, 5, STATUS_PASS, "/images/brembo-gt-brake-kit.jpg", "Porsche GT3, Ferrari 458, Nissan GT-R", new BigDecimal("4.98"), "RACING SPEC"),
                new Part(null, SKU_VORSTEINER, "Vorsteiner Aero Carbon Wing & Rear Diffuser Package", CAT_CARBON_AERO, "Vorsteiner USA", "Pre-preg 2x2 weave vacuum autoclave carbon • Aerodynamic downforce profile", 145000000L, 2, STATUS_PASS, "/images/gt3-carbon-wing.jpg", "Porsche 911 GT3 (992), McLaren 720S", new BigDecimal("4.90"), "ULTRA LIGHTWEIGHT")
        ));
    }

    private void syncTestAccounts() {
        syncUserDisplayNames();
        syncOfficialParts();
    }

    private void syncUserDisplayNames() {
        Map<String, String> englishNames = Map.of(
                USER_ADMIN, ROLE_NAME_ADMIN,
                USER_ADMIN_GARAGE, "Tuan Tran",
                USER_TECH_LEAD, "Long Nguyen",
                USER_TECH_JUNIOR, "Duc Vu",
                USER_SALES_STAFF, "Minh Le",
                USER_OWNER_STARTER, "Minh Pham",
                USER_OWNER_BUSINESS, "Khoa Vo"
        );

        englishNames.forEach((username, cleanName) ->
                userRepository.findByUsername(username).ifPresent(u -> {
                    boolean needsSave = false;
                    if (!passwordEncoder.matches(DEFAULT_PASSWORD, u.getPasswordHash())) {
                        u.setPasswordHash(passwordEncoder.encode(DEFAULT_PASSWORD));
                        needsSave = true;
                    }
                    if (u.getFullName() == null || !u.getFullName().equals(cleanName)) {
                        u.setFullName(cleanName);
                        needsSave = true;
                    }
                    if (needsSave) {
                        userRepository.save(u);
                    }
                })
        );
    }

    private void syncOfficialParts() {
        List<Part> targetParts = List.of(
                new Part(null, SKU_BBS_FIR, "BBS FI-R Forged Monoblock Wheel Set 20\"/21\"", CAT_WHEELS_RIMS, BRAND_BBS_GERMANY, "Ultra-lightweight aerospace forged aluminum • PCD 5x112 / ET35 • 7.8 kg/wheel", 215000000L, 8, STATUS_PASS, IMG_BBS_FIR, "Porsche 911 GT3 (992), BMW M3/M4 (G80/G82)", new BigDecimal("4.90"), "HOT / BESTSELLER"),
                new Part(null, SKU_RAYS_TE37, "Volk Racing TE37 Ultra M-Spec Forged 20\"", CAT_WHEELS_RIMS, "Rays Japan", "Motorsport-grade forged monoblock • PCD 5x114.3 • Bronze Anodized finish", 185000000L, 6, STATUS_PASS, "/images/rays-te37-ultra.jpg", "Nissan GT-R R35, Honda Civic Type R", new BigDecimal("5.00"), "TRACK LEGEND"),
                new Part(null, SKU_WORK_VSXX, "WORK VS-XX 19\" Aftermarket Wheel", CAT_WHEELS_RIMS, "WORK Wheels", "19-inch 3-piece modular forged construction • Classic mesh design • PCD 5x114.3", 105000000L, 8, STATUS_PASS, "/images/work-vs-xx-wheel.jpg", COMPAT_F458, new BigDecimal("4.95"), "CC BY 4.0 VERIFIED"),
                new Part(null, SKU_GEN_GTWING, "Carbon Aero GT Wing", CAT_REAR_SPOILERS, BRAND_TRACK_AERO, "Gloss carbon fiber airfoil blade • Twin CNC aluminum uprights • High-downforce track profile", 61250000L, 5, STATUS_PASS, "/images/carbon-gt-wing.jpg", COMPAT_F458, new BigDecimal("4.92"), "TRACK SPEC"),
                new Part(null, SKU_CARB_AERO, "Carbon Fiber Aerodynamics Package", CAT_CARBON_AERO, BRAND_TRACK_AERO, "Pre-preg carbon fiber front splitter extensions • Side skirts • Rear diffuser aero fins", 80000000L, 4, STATUS_PASS, IMG_CARBON_AERO, COMPAT_F458, new BigDecimal("4.93"), "TRACK SPEC"),
                new Part(null, SKU_AKR_TITAN, "Akrapovič Evolution Line Titanium Exhaust System", "Exhaust Systems", "Akrapovič", "Full Titanium construction • Bluetooth active flap control • -11.4 kg weight savings", 185000000L, 3, STATUS_PASS, "/images/akrapovic-evolution-line.jpg", "Porsche 992 GT3 / GT3 RS, Carrera S", new BigDecimal("4.95"), "SIGNATURE SOUND"),
                new Part(null, SKU_KW_V4, "KW Suspensions V4 Clubsport 3-Way Coilover Kit", "Coilovers & Shocks", "KW Automotive", "16-click rebound & independent high/low speed compression • Uniball camber plates", 123000000L, 4, STATUS_PASS, "/images/kw-v4-clubsport.jpg", "BMW M4, Porsche 911 GT3, McLaren 720S", new BigDecimal("4.85"), "TRACK READY"),
                new Part(null, SKU_BREMBO_GT, "Brembo GT-S 6-Piston Big Brake Kit 380x34mm", "Brake Systems", "Brembo Racing", "Radial monoblock caliper • 2-piece Type 3 slotted disc • 800°C thermal endurance", 96250000L, 5, STATUS_PASS, "/images/brembo-gt-brake-kit.jpg", "Porsche GT3, Ferrari 458, Nissan GT-R, BMW 320i Sedan (F30)", new BigDecimal("4.98"), "RACING SPEC"),
                new Part(null, SKU_VORSTEINER, "Vorsteiner Aero Carbon Wing & Rear Diffuser Package", CAT_CARBON_AERO, "Vorsteiner USA", "Pre-preg 2x2 weave vacuum autoclave carbon • Aerodynamic downforce profile", 145000000L, 2, STATUS_PASS, "/images/gt3-carbon-wing.jpg", "Porsche 911 GT3 (992), McLaren 720S", new BigDecimal("4.90"), "ULTRA LIGHTWEIGHT"),
                new Part(null, SKU_BBS_CHR, "BBS CH-R 19\" Forged Flow-Formed Wheel Set (5x120)", CAT_WHEELS_RIMS, BRAND_BBS_GERMANY, "Flow-formed motorsport alloy • PCD 5x120 / ET35 / CB 72.6mm • Direct F30 fitment", 118000000L, 6, STATUS_PASS, IMG_BBS_FIR, "BMW 320i Sedan (F30), BMW 3 Series F30", new BigDecimal("4.94"), "F30 DIRECT FIT"),
                new Part(null, SKU_MP_DUCKTAIL, "BMW M-Performance Carbon Trunk Lip Spoiler (F30)", CAT_REAR_SPOILERS, BRAND_BMW_MP, "Pre-preg 2x2 dry carbon fiber trunk lip • OEM F30 decklid contour • Zero drilling", 28500000L, 7, STATUS_PASS, IMG_CARBON_AERO, "BMW 320i Sedan (F30), BMW 3 Series F30", new BigDecimal("4.91"), "OEM+ CARBON")
        );

        List<String> obsoleteSkus = List.of("NOV-NF4-21-F458", "LB-WORKS-458-AERO-CFRP", "LB-458-GT-WING-CFRP", "LB-458-DUCKTAIL-CFRP");
        obsoleteSkus.forEach(sku -> partRepository.findBySku(sku).ifPresent(partRepository::delete));

        targetParts.forEach(tp -> {
            Part p = partRepository.findBySku(tp.getSku()).orElse(tp);
            p.setPartName(tp.getPartName());
            p.setCategory(tp.getCategory());
            p.setBrand(tp.getBrand());
            p.setSpecifications(tp.getSpecifications());
            p.setPriceVnd(tp.getPriceVnd());
            p.setStockQuantity(tp.getStockQuantity());
            p.setImageUrl(tp.getImageUrl());
            p.setCompatibleVehicles(tp.getCompatibleVehicles());
            p.setRating(tp.getRating());
            p.setBadge(tp.getBadge());
            applyEngineeringFitmentSpecs(p, tp.getSku());
            partRepository.save(p);
        });
    }

    private void applyEngineeringFitmentSpecs(Part p, String sku) {
        switch (sku) {
            case SKU_BBS_FIR -> {
                p.setBoltPattern(PCD_5X112);
                p.setWheelDiameterInch(WHEEL_DIAM_20);
                p.setWheelWidthInch(new BigDecimal("9.5"));
                p.setOffsetEt(35);
                p.setCenterBoreMm(new BigDecimal("66.6"));
            }
            case SKU_RAYS_TE37 -> {
                p.setBoltPattern(PCD_5X114_3);
                p.setWheelDiameterInch(WHEEL_DIAM_20);
                p.setWheelWidthInch(new BigDecimal("10.0"));
                p.setOffsetEt(30);
                p.setCenterBoreMm(new BigDecimal("66.1"));
            }
            case SKU_WORK_VSXX -> {
                p.setAssetUrl("/models/parts/ferrari-458/wheels/work-vs-xx.glb");
                p.setMaterial("3-Piece Modular Forged Alloy");
                p.setBoltPattern(PCD_5X114_3);
                p.setWheelDiameterInch(WHEEL_DIAM_19);
                p.setWheelWidthInch(new BigDecimal("10.0"));
                p.setOffsetEt(30);
                p.setCenterBoreMm(new BigDecimal("67.1"));
            }
            case SKU_GEN_GTWING -> {
                p.setAssetUrl("/models/parts/ferrari-458/spoilers/big-country-labs-style-wing.glb");
                p.setMaterial("Gloss Carbon Fiber & CNC Aluminum");
            }
            case SKU_BREMBO_GT -> {
                p.setBoltPattern("Universal");
                p.setBrakeDiscDiameterMm(380);
                p.setMinWheelDiameterInch(WHEEL_DIAM_19);
            }
            case SKU_BBS_CHR -> {
                p.setAssetUrl("/models/parts/ferrari-458/wheels/bbs-lm.glb");
                p.setMaterial("Flow-Formed Motorsport Alloy");
                p.setBoltPattern("5x120");
                p.setWheelDiameterInch(WHEEL_DIAM_19);
                p.setWheelWidthInch(new BigDecimal("8.5"));
                p.setOffsetEt(35);
                p.setCenterBoreMm(new BigDecimal("72.6"));
            }
            case SKU_MP_DUCKTAIL -> p.setMaterial("2x2 Pre-Preg Carbon Fiber");
            default -> {
                // Other catalog SKUs do not carry 3D mesh or wheel fitment overrides.
            }
        }
    }

    private void seedCars() {
        List<Car> initialCars = List.of(
            new Car(
                null,
                "ferrari-458",
                "Ferrari",
                "458 Italia",
                "2009–2015",
                BODY_SUPERCAR_COUPE,
                "4.5L V8 · 562hp · 0-100: 3.4s",
                PCD_5X114_3,
                WHEEL_DIAM_20,
                1380,
                562,
                328000L,
                "Maranello, Italy",
                "#CC0000",
                "#CC0000",
                COLOR_SILVER,
                COLOR_GLASS_CLEAR,
                "/models/ferrari.glb",
                STATUS_READY_FOR_3D,
                "{\"performance\":[{\"label\":\"Engine\",\"value\":\"4.5L V8 Naturally Aspirated\"},{\"label\":\"Power\",\"value\":\"562 hp @ 9,000 rpm\"},{\"label\":\"Torque\",\"value\":\"398 lb-ft @ 6,000 rpm\"},{\"label\":\"0–100 km/h\",\"value\":\"3.4 seconds\"},{\"label\":\"Top Speed\",\"value\":\"325 km/h\"},{\"label\":\"Transmission\",\"value\":\"7-speed Dual Clutch\"},{\"label\":\"Weight\",\"value\":\"1,380 kg\"}],\"aerodynamics\":[{\"label\":\"Downforce\",\"value\":\"140 kg @ 200 km/h\"},{\"label\":\"Front Splitter\",\"value\":\"Carbon Fibre Fixed\"},{\"label\":\"Diffuser\",\"value\":\"Active Variable\"},{\"label\":\"Cd\",\"value\":\"0.33\"},{\"label\":\"Cl\",\"value\":\"-0.26\"}],\"suspension\":[{\"label\":\"Front\",\"value\":\"Double Wishbone MagneRide\"},{\"label\":\"Rear\",\"value\":\"Multi-Link Adaptive\"},{\"label\":\"Dampers\",\"value\":\"Magneto-rheological\"},{\"label\":\"Springs\",\"value\":\"Coilover Adjustable\"}]}"
            ),
            new Car(
                null,
                "lamborghini-aventador",
                "Lamborghini",
                "Aventador LP700",
                "2011–2021",
                BODY_SUPERCAR_COUPE,
                "6.5L V12 · 700hp · 0-100: 2.9s",
                PCD_5X112,
                WHEEL_DIAM_20,
                1575,
                700,
                393000L,
                "Sant'Agata Bolognese, Italy",
                "#F5C400",
                "#F5C400",
                COLOR_DARK,
                COLOR_DARK,
                "/models/lamborghini.glb",
                STATUS_READY_FOR_3D,
                "{\"performance\":[{\"label\":\"Engine\",\"value\":\"6.5L L539 60° V12\"},{\"label\":\"Power\",\"value\":\"700 hp @ 8,250 rpm\"},{\"label\":\"Torque\",\"value\":\"509 lb-ft @ 5,500 rpm\"},{\"label\":\"0–100 km/h\",\"value\":\"2.9 seconds\"},{\"label\":\"Top Speed\",\"value\":\"350 km/h\"},{\"label\":\"Transmission\",\"value\":\"7-speed ISR Independent Shifting\"},{\"label\":\"Weight\",\"value\":\"1,575 kg\"}],\"aerodynamics\":[{\"label\":\"Downforce\",\"value\":\"220 kg @ 250 km/h\"},{\"label\":\"Front Splitter\",\"value\":\"Carbon Aero Inlets\"},{\"label\":\"Rear Wing\",\"value\":\"Active 3-Position Electronically Managed\"},{\"label\":\"Cd\",\"value\":\"0.33\"},{\"label\":\"Cl\",\"value\":\"-0.35\"}],\"suspension\":[{\"label\":\"Front\",\"value\":\"Formula 1 Style Pushrod Magneto\"},{\"label\":\"Rear\",\"value\":\"Pushrod Horizontal Damper\"},{\"label\":\"Dampers\",\"value\":\"Magneto-rheological Pushrod\"},{\"label\":\"Springs\",\"value\":\"Öhlins Race Coilover\"}]}"
            ),
            new Car(
                null,
                "porsche-gt3",
                "Porsche",
                "911 GT3 RS",
                "2022–2025",
                "Track Coupé",
                "4.0L Flat-6 · 525hp · 0-100: 3.2s",
                "5x130",
                WHEEL_DIAM_20,
                1450,
                525,
                224000L,
                "Stuttgart-Zuffenhausen, Germany",
                "#0A1A6E",
                "#FAFAFA",
                COLOR_SILVER,
                COLOR_GLASS_CLEAR,
                "/models/porsche.glb",
                STATUS_READY_FOR_3D,
                "{\"performance\":[{\"label\":\"Engine\",\"value\":\"4.0L Flat-6 Natural Aspirated\"},{\"label\":\"Power\",\"value\":\"525 hp @ 8,500 rpm\"},{\"label\":\"Torque\",\"value\":\"343 lb-ft @ 6,300 rpm\"},{\"label\":\"0–100 km/h\",\"value\":\"3.2 seconds\"},{\"label\":\"Top Speed\",\"value\":\"296 km/h\"},{\"label\":\"Transmission\",\"value\":\"7-speed PDK\"},{\"label\":\"Weight\",\"value\":\"1,450 kg\"}],\"aerodynamics\":[{\"label\":\"Downforce\",\"value\":\"860 kg @ 285 km/h\"},{\"label\":\"Swan-Neck Wing\",\"value\":\"2-Position Manual DRS Active\"},{\"label\":\"Front Lid\",\"value\":\"Carbon Aero Package With Vents\"},{\"label\":\"Cd\",\"value\":\"0.36\"},{\"label\":\"Cl\",\"value\":\"-1.25\"}],\"suspension\":[{\"label\":\"Front\",\"value\":\"Double Wishbone Pushrod\"},{\"label\":\"Rear\",\"value\":\"Multi-link Lightweight\"},{\"label\":\"Dampers\",\"value\":\"PASM Sport 20mm Lowered\"},{\"label\":\"Springs\",\"value\":\"GT3 RS Race-Tuned\"}]}"
            ),
            new Car(
                null,
                "mclaren-720s",
                "McLaren",
                "720S",
                "2017–2023",
                BODY_SUPERCAR_COUPE,
                "4.0L TT V8 · 720hp · 0-100: 2.8s",
                PCD_5X112,
                WHEEL_DIAM_19,
                1332,
                720,
                312000L,
                "Woking, United Kingdom",
                "#FF6B00",
                "#FF6B00",
                COLOR_SILVER,
                COLOR_DARK,
                "/models/mclaren.glb",
                STATUS_READY_FOR_3D,
                "{\"performance\":[{\"label\":\"Engine\",\"value\":\"4.0L Twin-Turbo V8 M840T\"},{\"label\":\"Power\",\"value\":\"720 hp @ 7,500 rpm\"},{\"label\":\"Torque\",\"value\":\"568 lb-ft @ 5,500 rpm\"},{\"label\":\"0–100 km/h\",\"value\":\"2.8 seconds\"},{\"label\":\"Top Speed\",\"value\":\"341 km/h\"},{\"label\":\"Transmission\",\"value\":\"7-speed SSG Dual Clutch\"},{\"label\":\"Weight\",\"value\":\"1,332 kg\"}],\"aerodynamics\":[{\"label\":\"Downforce\",\"value\":\"1,000+ kg @ 250 km/h\"},{\"label\":\"Active Wing\",\"value\":\"Integrated Active Airbrake\"},{\"label\":\"Front\",\"value\":\"Carbon MonoCell II Front Sub\"},{\"label\":\"Cd\",\"value\":\"0.32\"},{\"label\":\"Cl\",\"value\":\"-0.46\"}],\"suspension\":[{\"label\":\"Front\",\"value\":\"Proactive Chassis Control II\"},{\"label\":\"Rear\",\"value\":\"Wishbone Hydraulic Interconnect\"},{\"label\":\"Dampers\",\"value\":\"3-Stage Variable PCC II\"},{\"label\":\"Springs\",\"value\":\"High-Performance GTR Race\"}]}"
            ),
            new Car(
                null,
                "bmw-m4-csl",
                "BMW",
                "M4 Competition",
                "2022–2024",
                "Performance Coupé",
                "3.0L TT I6 · 503hp · 0-100: 3.8s",
                PCD_5X112,
                WHEEL_DIAM_19,
                1725,
                503,
                82000L,
                "Munich, Bavaria, Germany",
                "#0066CC",
                COLOR_DARK,
                COLOR_SILVER,
                COLOR_GLASS_CLEAR,
                "/models/bmw.glb",
                STATUS_READY_FOR_3D,
                "{\"performance\":[{\"label\":\"Engine\",\"value\":\"3.0L Twin-Turbo I6 S58\"},{\"label\":\"Power\",\"value\":\"503 hp @ 6,250 rpm\"},{\"label\":\"Torque\",\"value\":\"479 lb-ft @ 2,750 rpm\"},{\"label\":\"0–100 km/h\",\"value\":\"3.8 seconds\"},{\"label\":\"Top Speed\",\"value\":\"290 km/h\"},{\"label\":\"Transmission\",\"value\":\"8-speed M Steptronic\"},{\"label\":\"Weight\",\"value\":\"1,725 kg\"}],\"aerodynamics\":[{\"label\":\"Downforce\",\"value\":\"95 kg @ 200 km/h\"},{\"label\":\"Front Splitter\",\"value\":\"CFRP M Performance Inlets\"},{\"label\":\"Rear Wing\",\"value\":\"Carbon Diffuser & Lip\"},{\"label\":\"Cd\",\"value\":\"0.34\"},{\"label\":\"Cl\",\"value\":\"-0.22\"}],\"suspension\":[{\"label\":\"Front\",\"value\":\"Double Wishbone 5-Link\"},{\"label\":\"Rear\",\"value\":\"5-Link Integral Active Steer\"},{\"label\":\"Dampers\",\"value\":\"M Adaptive Suspension EDC\"},{\"label\":\"Springs\",\"value\":\"M Competition Sport Tuned\"}]}"
            ),
            new Car(
                null,
                "bmw-320i-f30",
                "BMW",
                "320i Sedan (F30)",
                "2012–2018",
                "Sports Sedan",
                "2.0L TwinPower Turbo · 184hp · 0-100: 7.3s",
                "5x120",
                new BigDecimal("18.0"),
                1495,
                184,
                42000L,
                "Munich, Germany · CC BY Merc_TV",
                "#0066CC",
                "#FAFAFA",
                COLOR_SILVER,
                "#161C24",
                "/models/bmw_f30.glb",
                STATUS_READY_FOR_3D,
                "{\"performance\":[{\"label\":\"Engine\",\"value\":\"2.0L TwinPower Turbo I4 (N20/B48)\"},{\"label\":\"Power\",\"value\":\"184 hp @ 5,000 rpm\"},{\"label\":\"Torque\",\"value\":\"270 Nm (199 lb-ft)\"},{\"label\":\"0–100 km/h\",\"value\":\"7.3 seconds\"},{\"label\":\"Top Speed\",\"value\":\"235 km/h\"},{\"label\":\"Transmission\",\"value\":\"8-speed ZF Steptronic\"},{\"label\":\"Weight\",\"value\":\"1,495 kg\"}],\"aerodynamics\":[{\"label\":\"Drag Coefficient\",\"value\":\"Cd 0.26\"},{\"label\":\"Front Aero\",\"value\":\"M-Performance Carbon Splitter Ready\"},{\"label\":\"Rear Trunk\",\"value\":\"Ducktail / GT Wing Mount Ready\"},{\"label\":\"Mirror Caps\",\"value\":\"Carbon / Gloss Black Swap\"}],\"suspension\":[{\"label\":\"Front\",\"value\":\"Double-Joint Spring Strut Axle\"},{\"label\":\"Rear\",\"value\":\"Five-Link Independent Axle\"},{\"label\":\"Hub Spec\",\"value\":\"PCD 5x120 · CB 72.6mm · ET34\"},{\"label\":\"Brakes\",\"value\":\"312mm Ventilated Rotor (BBK Ready)\"}]}"
            )
        );

        initialCars.forEach(car -> {
            StockWheelSpec spec = STOCK_WHEEL_SPECS.get(car.getSlug());
            if (spec != null) {
                car.setStockWheelWidthInch(spec.widthInch());
                car.setStockOffsetEt(spec.offsetEt());
                car.setStockCenterBoreMm(spec.centerBoreMm());
                car.setStockBrakeDiscMm(spec.brakeDiscMm());
            }

            carRepository.findBySlug(car.getSlug()).ifPresentOrElse(
                existing -> updateExistingCar(existing, car),
                () -> carRepository.save(car)
            );
        });
    }

    private void updateExistingCar(Car existing, Car source) {
        existing.setBrand(source.getBrand());
        existing.setModel(source.getModel());
        existing.setYearManufactured(source.getYearManufactured());
        existing.setBodyType(source.getBodyType());
        existing.setTagline(source.getTagline());
        existing.setStockBoltPattern(source.getStockBoltPattern());
        existing.setStockWheelSizeInch(source.getStockWheelSizeInch());
        existing.setStockWheelWidthInch(source.getStockWheelWidthInch());
        existing.setStockOffsetEt(source.getStockOffsetEt());
        existing.setStockCenterBoreMm(source.getStockCenterBoreMm());
        existing.setStockBrakeDiscMm(source.getStockBrakeDiscMm());
        existing.setCurbWeightKg(source.getCurbWeightKg());
        existing.setHorsepower(source.getHorsepower());
        existing.setPriceUsd(source.getPriceUsd());
        existing.setBadge(source.getBadge());
        existing.setAccentColor(source.getAccentColor());
        existing.setDefaultBodyColor(source.getDefaultBodyColor());
        existing.setDefaultRimColor(source.getDefaultRimColor());
        existing.setDefaultGlassColor(source.getDefaultGlassColor());
        existing.setModel3dPath(source.getModel3dPath());
        existing.setStatus(source.getStatus());
        existing.setSpecsJson(source.getSpecsJson());
        carRepository.save(existing);
    }

    private void seedQuotationsAndWorkOrders() {
        if (quotationRepository.count() > 0) {
            return;
        }

        User creator = userRepository.findByUsername(USER_SALES_STAFF)
                .or(() -> userRepository.findByUsername(USER_ADMIN_GARAGE))
                .orElse(null);
        User techLead = userRepository.findByUsername(USER_TECH_LEAD).orElse(null);
        Garage garage = garageRepository.findAll().stream().findFirst().orElse(null);

        if (garage == null) {
            return;
        }

        // Quotation 1: Approved quote with active work order
        Quotation q1 = new Quotation();
        q1.setQuotationNumber("VT-QTE-2026-089");
        q1.setCustomer(creator);
        q1.setCarModel("Porsche 911 GT3 RS");
        q1.setCustomerName("Khôi Đặng");
        q1.setCustomerPhone("+84 988 776 655");
        q1.setGarage(garage);
        q1.setGarageName(garage.getGarageName());
        q1.setPartsTotal(345000000L);
        q1.setLaborTotal(15000000L);
        q1.setDiscountAmount(20000000L);
        q1.setTaxAmount(0L);
        q1.setFinalTotal(340000000L);
        q1.setStatus("APPROVED");
        q1.setLegalStatus(STATUS_PASS);
        q1.setNotes("High-downforce aero pack + BBS Forged Titanium wheels & Akrapovič Evolution Line exhaust");

        List<QuotationItem> q1Items = new ArrayList<>();
        QuotationItem item1 = new QuotationItem(null, q1, null, "BBS FI-R Forged Titanium Wheels (Set of 4)", SKU_BBS_FIR, "Wheels", 1, 185000000L, 185000000L);
        QuotationItem item2 = new QuotationItem(null, q1, null, "Akrapovič Evolution Line Titanium Exhaust", SKU_AKR_TITAN, "Exhaust", 1, 160000000L, 160000000L);
        q1Items.add(item1);
        q1Items.add(item2);
        q1.setItems(q1Items);

        Quotation savedQ1 = quotationRepository.save(q1);

        // WorkOrder 1: Dispatched from approved Quotation 1
        WorkOrder wo1 = new WorkOrder();
        wo1.setWorkOrderNumber("WO-2026-001");
        wo1.setQuotation(savedQ1);
        wo1.setCustomer(creator);
        wo1.setTechnician(techLead);
        wo1.setVehicleModel("Porsche 911 GT3 RS");
        wo1.setGarage(garage);
        wo1.setBayNumber("Bay 02 - Dyno & Performance Alignment");
        wo1.setStatus("IN_PROGRESS");
        wo1.setProgress(65);
        wo1.setPriority("HIGH");
        wo1.setNotes("BBS wheel balance & fitment inspection completed. Akrapovič titanium exhaust fitment in progress on lift 2.");
        wo1.setStartedAt(LocalDateTime.now(APP_ZONE).minusHours(4));
        workOrderRepository.save(wo1);

        // Quotation 2: Pending Sent quotation
        Quotation q2 = new Quotation();
        q2.setQuotationNumber("VT-QTE-2026-092");
        q2.setCustomer(creator);
        q2.setCarModel("Ferrari 458 Italia");
        q2.setCustomerName("Khôi Đặng");
        q2.setCustomerPhone("+84 988 776 655");
        q2.setGarage(garage);
        q2.setGarageName(garage.getGarageName());
        q2.setPartsTotal(145000000L);
        q2.setLaborTotal(10000000L);
        q2.setDiscountAmount(5000000L);
        q2.setTaxAmount(0L);
        q2.setFinalTotal(150000000L);
        q2.setStatus("SENT");
        q2.setLegalStatus(STATUS_PASS);
        q2.setNotes("Brembo GT Big Brake Kit conversion package with 6-piston monobloc calipers");

        List<QuotationItem> q2Items = new ArrayList<>();
        QuotationItem item3 = new QuotationItem(null, q2, null, "Brembo GT 6-Piston BBK Monobloc Front Kit", SKU_BREMBO_GT, "Brakes", 1, 145000000L, 145000000L);
        q2Items.add(item3);
        q2.setItems(q2Items);

        quotationRepository.save(q2);
    }
}
