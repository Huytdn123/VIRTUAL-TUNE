package com.virtualtune.seeder;

import com.virtualtune.model.Garage;
import com.virtualtune.model.Permission;
import com.virtualtune.model.Role;
import com.virtualtune.model.User;
import com.virtualtune.repository.GarageRepository;
import com.virtualtune.repository.PermissionRepository;
import com.virtualtune.repository.RoleRepository;
import com.virtualtune.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class UserAndGarageSeeder {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String DEFAULT_PASSWORD = "password123";

    private static final String PERM_EXECUTE_WO = "EXECUTE_WORK_ORDER";
    private static final String PERM_VALIDATE_FITMENT = "VALIDATE_FITMENT";
    private static final String PERM_CUSTOMIZE_3D = "CUSTOMIZE_3D";

    private static final String USER_ADMIN = "admin";
    private static final String USER_ADMIN_GARAGE = "admin_garage";
    private static final String USER_TECH_LEAD = "tech_lead";
    private static final String USER_TECH_JUNIOR = "tech_junior";
    private static final String USER_SALES_STAFF = "sales_staff";
    private static final String ADMIN_FULL_NAME = "System Administrator";

    private final GarageRepository garageRepository;
    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserAndGarageSeeder(GarageRepository garageRepository,
                               PermissionRepository permissionRepository,
                               RoleRepository roleRepository,
                               UserRepository userRepository,
                               PasswordEncoder passwordEncoder) {
        this.garageRepository = garageRepository;
        this.permissionRepository = permissionRepository;
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void seed() {
        Garage garage = ensureDefaultGarage();
        List<Permission> allPerms = ensurePermissions();

        Role adminRole = ensureRole("ADMIN", ADMIN_FULL_NAME,
                "Full system access, audit, security and multi-tenant management", "#EF4444",
                new HashSet<>(allPerms));
        Role garageOwnerRole = ensureRole("GARAGE_OWNER", "Garage Owner (B2B)",
                "Executive management, bay dispatch, quotation approvals, team administration", "#6091C3",
                new HashSet<>(allPerms));
        Role techLeadRole = ensureRole("LEAD_TECHNICIAN", "Master Technician",
                "Work order execution, kinematic alignment, 3D CAD fitment & tolerance appraisal", "#10B981",
                filterPermissions(allPerms, Set.of("VIEW_DASHBOARD", "DISPATCH_BAY", PERM_EXECUTE_WO, PERM_VALIDATE_FITMENT, PERM_CUSTOMIZE_3D, "VIEW_WARRANTY")));
        Role staffRole = ensureRole("STAFF", "Sales & Technician Staff",
                "3D consultation, CRM, quotation drafting within limit, work order updates", "#10B981",
                filterPermissions(allPerms, Set.of(PERM_EXECUTE_WO, PERM_VALIDATE_FITMENT, PERM_CUSTOMIZE_3D, "REQUEST_QUOTE")));
        Role guestRole = ensureRole("GUEST", "Guest Viewer",
                "View shared 3D build links without login", "#F59E0B",
                filterPermissions(allPerms, Set.of(PERM_CUSTOMIZE_3D)));

        String defaultBcrypt = passwordEncoder.encode(DEFAULT_PASSWORD);
        seedUserIfMissing(USER_ADMIN, defaultBcrypt, ADMIN_FULL_NAME, "admin@virtualtune.com", "+84 901 000 001", adminRole, garage, "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150", null);
        seedUserIfMissing(USER_ADMIN_GARAGE, defaultBcrypt, "Tuan Tran", "tuan.tran@autotune-saigon.vn", "+84 908 112 345", garageOwnerRole, garage, "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150", null);
        seedUserIfMissing(USER_TECH_LEAD, defaultBcrypt, "Long Nguyen", "long.tech@autotune-saigon.vn", "+84 912 345 678", techLeadRole, garage, "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150", "TECHNICIAN");
        seedUserIfMissing(USER_TECH_JUNIOR, defaultBcrypt, "Duc Vu", "duc.vu@autotune-saigon.vn", "+84 933 889 900", staffRole, garage, "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150", "TECHNICIAN");
        seedUserIfMissing(USER_SALES_STAFF, defaultBcrypt, "Minh Le", "minh.sales@autotune-saigon.vn", "+84 944 556 677", staffRole, garage, "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150", "SALES");
    }

    private Garage ensureDefaultGarage() {
        if (garageRepository.count() > 0) {
            return garageRepository.findAll().get(0);
        }
        Garage garage = new Garage(
                "GARAGE-SGN-01",
                "AutoTune Saigon Performance Hub",
                "12 Sala Boulevard, An Loi Dong, Thu Duc City",
                "Ho Chi Minh City",
                "+84 28 3888 9999",
                "contact@autotune-saigon.vn"
        );
        garage.setTotalBays(4);
        garage.setActiveBays(3);
        garage.setMonthlyRevenueVnd(845000000L);
        garage.setFitmentAccuracyRate(new BigDecimal("99.98"));
        garage.setRating(new BigDecimal("4.95"));
        garage.setStatus(STATUS_ACTIVE);
        return garageRepository.save(garage);
    }

    private List<Permission> ensurePermissions() {
        if (permissionRepository.count() == 0) {
            permissionRepository.saveAll(List.of(
                    new Permission(null, "VIEW_DASHBOARD", "Executive Operations Dashboard", "DASHBOARD"),
                    new Permission(null, "MANAGE_FINANCE", "Financial & Revenue Management", "FINANCE"),
                    new Permission(null, "DISPATCH_BAY", "Service Bay Dispatch & Scheduling", "WORK_ORDER"),
                    new Permission(null, "MANAGE_TEAM", "Staff & User Administration", "ACCOUNTS"),
                    new Permission(null, PERM_EXECUTE_WO, "Work Order Execution & Updates", "WORK_ORDER"),
                    new Permission(null, PERM_VALIDATE_FITMENT, "Fitment Tolerance Verification", "FITMENT"),
                    new Permission(null, PERM_CUSTOMIZE_3D, "3D CAD Studio Configurator", "STUDIO"),
                    new Permission(null, "REQUEST_QUOTE", "Commercial Quotation Request", "QUOTATION"),
                    new Permission(null, "VIEW_WARRANTY", "Digital Warranty Passport", "WARRANTY")
            ));
        }
        return permissionRepository.findAll();
    }

    private Set<Permission> filterPermissions(List<Permission> allPerms, Set<String> allowedCodes) {
        return allPerms.stream()
                .filter(p -> allowedCodes.contains(p.getPermissionCode()))
                .collect(Collectors.toSet());
    }

    private Role ensureRole(String code, String name, String desc, String colorHex, Set<Permission> perms) {
        return roleRepository.findByRoleCode(code).orElseGet(() -> {
            Role r = new Role(null, code, name, desc, colorHex);
            r.setPermissions(perms);
            return roleRepository.save(r);
        });
    }

    private void seedUserIfMissing(String username, String passwordHash, String fullName, String email,
                                   String phone, Role role, Garage garage, String avatarUrl, String workGroup) {
        if (userRepository.findByUsername(username).isEmpty()) {
            User u = new User(null, username, passwordHash, fullName, email, phone, role, garage, avatarUrl, STATUS_ACTIVE);
            u.setWorkGroup(workGroup);
            userRepository.save(u);
        }
    }

    public void syncAccounts() {
        Map<String, String> englishNames = Map.of(
                USER_ADMIN, ADMIN_FULL_NAME,
                USER_ADMIN_GARAGE, "Tuan Tran",
                USER_TECH_LEAD, "Long Nguyen",
                USER_TECH_JUNIOR, "Duc Vu",
                USER_SALES_STAFF, "Minh Le"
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
}
