package com.virtualtune.service.impl;

import com.virtualtune.dto.CreateBuildRequest;
import com.virtualtune.dto.GarageBrandingDTO;
import com.virtualtune.dto.SubscriptionInfoDTO;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.model.Car;
import com.virtualtune.model.CarBuild;
import com.virtualtune.model.User;
import com.virtualtune.repository.CarBuildRepository;
import com.virtualtune.repository.CarRepository;
import com.virtualtune.repository.UserRepository;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.service.CarBuildService;
import com.virtualtune.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

@Service
public class CarBuildServiceImpl implements CarBuildService {

    private static final String BUILD_NOT_FOUND_PREFIX = "Build not found with code: ";
    private static final String OWNERSHIP_DENIED_PREFIX = "You do not have permission to ";
    private static final String SHARE_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final ZoneId APP_ZONE = ZoneId.systemDefault();
    private static final List<Map.Entry<String, String>> SLUG_PREFIXES = List.of(
            Map.entry("ferrari", "F458"),
            Map.entry("lamborghini", "AVENT"),
            Map.entry("porsche", "GT3RS"),
            Map.entry("mclaren", "720S"),
            Map.entry("nissan", "GTR35"),
            Map.entry("gtr", "GTR35"),
            Map.entry("f30", "F30"),
            Map.entry("320i", "F30"),
            Map.entry("bmw", "M4CSL"),
            Map.entry("m4", "M4CSL")
    );

    private final CarBuildRepository carBuildRepository;
    private final CarRepository carRepository;
    private final UserRepository userRepository;
    private final SubscriptionService subscriptionService;
    private final SecureRandom random = new SecureRandom();

    public CarBuildServiceImpl(CarBuildRepository carBuildRepository,
                               CarRepository carRepository,
                               UserRepository userRepository,
                               SubscriptionService subscriptionService) {
        this.carBuildRepository = carBuildRepository;
        this.carRepository = carRepository;
        this.userRepository = userRepository;
        this.subscriptionService = subscriptionService;
    }

    @Override
    @Transactional
    public CarBuild createBuild(CreateBuildRequest request, String username) {
        Car car = resolveTargetCar(request.getCarSlug());
        User user = resolveUser(username);

        String targetBody = defaultIfNull(request.getBodyColor(), car.getDefaultBodyColor());
        String targetRim = defaultIfNull(request.getRimColor(), car.getDefaultRimColor());
        String targetGlass = defaultIfNull(request.getGlassColor(), car.getDefaultGlassColor());

        if (!Boolean.TRUE.equals(request.getForceNew())) {
            CarBuild reusable = findReusableBuild(
                    car.getSlug(), targetBody, targetRim, targetGlass, user, request.getBuildName()
            );
            if (reusable != null) {
                return enrichBranding(reusable);
            }
        }

        CarBuild build = new CarBuild();
        build.setShareCode(generateUniqueShareCode(car.getSlug()));
        build.setBuildName(resolveBuildName(request.getBuildName(), car));
        build.setCar(car);
        build.setUser(user);
        build.setGarage(user != null ? user.getGarage() : null);
        build.setBodyColor(targetBody);
        build.setBodyFinish(defaultIfNull(request.getBodyFinish(), "Metallic"));
        build.setRimColor(targetRim);
        build.setGlassColor(targetGlass);
        build.setSelectedPartsJson(defaultIfNull(request.getSelectedPartsJson(), "[]"));
        build.setTotalEstimatedCost(
                request.getTotalEstimatedCost() != null ? request.getTotalEstimatedCost() : car.getPriceUsd()
        );
        build.setCreatedAt(LocalDateTime.now(APP_ZONE));

        return enrichBranding(carBuildRepository.save(build));
    }

    private Car resolveTargetCar(String requestedSlug) {
        String carSlug = requestedSlug != null ? requestedSlug.trim() : "ferrari-458";
        return carRepository.findBySlug(carSlug)
                .orElseGet(() -> carRepository.findAll().stream().findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("No vehicle model available in catalog")));
    }

    private User resolveUser(String username) {
        if (username == null || username.isBlank()) {
            return null;
        }
        return userRepository.findByUsername(username).orElse(null);
    }

    private CarBuild findReusableBuild(String carSlug,
                                     String targetBody,
                                     String targetRim,
                                     String targetGlass,
                                     User user,
                                     String requestedBuildName) {
        List<CarBuild> existingList = carBuildRepository
                .findByCar_SlugAndBodyColorIgnoreCaseAndRimColorIgnoreCaseAndGlassColorIgnoreCaseOrderByCreatedAtDesc(
                        carSlug, targetBody, targetRim, targetGlass
                );

        if (user != null) {
            Long uid = user.getUserId();
            return existingList.stream()
                    .filter(b -> b.getUser() != null && b.getUser().getUserId().equals(uid))
                    .findFirst()
                    .orElse(null);
        }

        if (existingList.isEmpty()) {
            return null;
        }

        String targetName = requestedBuildName != null ? requestedBuildName.trim() : "";
        return existingList.stream()
                .filter(b -> targetName.isEmpty() || b.getBuildName().equalsIgnoreCase(targetName))
                .findFirst()
                .orElse(null);
    }

    private String resolveBuildName(String requestedName, Car car) {
        if (requestedName != null && !requestedName.isBlank()) {
            return requestedName.trim();
        }
        return car.getBrand() + " " + car.getModel() + " Custom";
    }

    private String defaultIfNull(String value, String fallback) {
        return value != null ? value : fallback;
    }

    @Override
    @Transactional(readOnly = true)
    public CarBuild getBuildByShareCode(String shareCode) {
        CarBuild build = carBuildRepository.findByShareCode(shareCode)
                .orElseThrow(() -> new ResourceNotFoundException("Build not found for share code: " + shareCode));
        return enrichBranding(build);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CarBuild> getRecentBuilds() {
        List<CarBuild> list;
        if (SecurityUtils.isAdmin()) {
            list = carBuildRepository.findTop10ByOrderByCreatedAtDesc();
        } else {
            Integer garageId = SecurityUtils.getCurrentGarageId();
            list = garageId != null
                    ? carBuildRepository.findTop10ByGarage_GarageIdOrderByCreatedAtDesc(garageId)
                    : carBuildRepository.findTop10ByGarageIsNullOrderByCreatedAtDesc();
        }
        return enrichBrandingList(list);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CarBuild> getUserBuilds(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return enrichBrandingList(carBuildRepository.findByUser_UserIdOrderByCreatedAtDesc(user.getUserId()));
    }

    @Override
    @Transactional
    public void deleteBuild(String shareCode, String username, boolean isAdminOrGarageOwner) {
        CarBuild build = carBuildRepository.findByShareCode(shareCode)
                .orElseThrow(() -> new ResourceNotFoundException(BUILD_NOT_FOUND_PREFIX + shareCode));

        verifyBuildOwnership(build, username, isAdminOrGarageOwner, "delete");
        carBuildRepository.delete(build);
    }

    @Override
    @Transactional
    public CarBuild renameBuild(String shareCode, String newName, String username, boolean isAdminOrGarageOwner) {
        CarBuild build = carBuildRepository.findByShareCode(shareCode)
                .orElseThrow(() -> new ResourceNotFoundException(BUILD_NOT_FOUND_PREFIX + shareCode));

        verifyBuildOwnership(build, username, isAdminOrGarageOwner, "modify");

        if (newName != null && !newName.trim().isEmpty()) {
            build.setBuildName(newName.trim());
        }

        return enrichBranding(carBuildRepository.save(build));
    }

    private void verifyBuildOwnership(CarBuild build, String username, boolean isAdminOrGarageOwner, String action) {
        if (SecurityUtils.isAdmin()) {
            return;
        }
        if (isAdminOrGarageOwner) {
            Integer currentGarageId = SecurityUtils.getCurrentGarageId();
            Integer buildGarageId = build.getGarage() != null ? build.getGarage().getGarageId() : null;
            if (currentGarageId != null && currentGarageId.equals(buildGarageId)) {
                return;
            }
            if (build.getUser() != null && username != null && build.getUser().getUsername().equals(username)) {
                return;
            }
            throw new ForbiddenException(OWNERSHIP_DENIED_PREFIX + action + " a build outside your garage.");
        }
        if (build.getUser() == null || username == null || !build.getUser().getUsername().equals(username)) {
            throw new ForbiddenException(OWNERSHIP_DENIED_PREFIX + action + " this build. Ownership required.");
        }
    }

    @Override
    @Transactional
    public CarBuild forkBuild(String shareCode, String username) {
        if (username == null || username.isBlank()) {
            throw new ForbiddenException("Authentication is required to fork a build.");
        }
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        CarBuild existing = carBuildRepository.findByShareCode(shareCode)
                .orElseThrow(() -> new ResourceNotFoundException(BUILD_NOT_FOUND_PREFIX + shareCode));

        String newShareCode = generateUniqueShareCode(existing.getCar().getSlug());

        CarBuild cloned = new CarBuild();
        cloned.setShareCode(newShareCode);
        cloned.setBuildName(existing.getBuildName() + " (Fork)");
        cloned.setCar(existing.getCar());
        cloned.setUser(user);
        cloned.setGarage(user.getGarage());
        cloned.setBodyColor(existing.getBodyColor());
        cloned.setBodyFinish(existing.getBodyFinish());
        cloned.setRimColor(existing.getRimColor());
        cloned.setGlassColor(existing.getGlassColor());
        cloned.setSelectedPartsJson(existing.getSelectedPartsJson());
        cloned.setTotalEstimatedCost(existing.getTotalEstimatedCost());
        cloned.setCreatedAt(LocalDateTime.now(APP_ZONE));

        return enrichBranding(carBuildRepository.save(cloned));
    }

    private CarBuild enrichBranding(CarBuild build) {
        if (build != null && build.getGarage() != null) {
            Integer gId = build.getGarage().getGarageId();
            SubscriptionInfoDTO sub = gId != null ? subscriptionService.getSubscriptionInfo(gId) : null;
            build.setGarageBranding(GarageBrandingDTO.fromEntity(build.getGarage(), sub));
        }
        return build;
    }

    private List<CarBuild> enrichBrandingList(List<CarBuild> builds) {
        builds.forEach(this::enrichBranding);
        return builds;
    }

    private String generateUniqueShareCode(String carSlug) {
        String prefix = resolveShareCodePrefix(carSlug);

        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder();
            sb.append("VT-").append(prefix).append("-");
            for (int i = 0; i < 4; i++) {
                sb.append(SHARE_CODE_CHARS.charAt(random.nextInt(SHARE_CODE_CHARS.length())));
            }
            String code = sb.toString();
            if (carBuildRepository.findByShareCode(code).isEmpty()) {
                return code;
            }
        }
        return "VT-" + prefix + "-" + System.currentTimeMillis() % 100000;
    }

    private String resolveShareCodePrefix(String carSlug) {
        if (carSlug == null) {
            return "BUILD";
        }
        for (Map.Entry<String, String> entry : SLUG_PREFIXES) {
            if (carSlug.contains(entry.getKey())) {
                return entry.getValue();
            }
        }
        return "BUILD";
    }
}
