package com.virtualtune.service.impl;

import com.virtualtune.dto.GarageBrandingDTO;
import com.virtualtune.dto.GarageProfileResponse;
import com.virtualtune.dto.GarageProfileUpdateRequest;
import com.virtualtune.dto.PlanDTO;
import com.virtualtune.dto.SubscriptionInfoDTO;
import com.virtualtune.exception.BadRequestException;
import com.virtualtune.exception.ForbiddenException;
import com.virtualtune.exception.ResourceNotFoundException;
import com.virtualtune.exception.SubscriptionReadOnlyException;
import com.virtualtune.exception.UnauthorizedException;
import com.virtualtune.model.Garage;
import com.virtualtune.model.GarageLogo;
import com.virtualtune.model.Plan;
import com.virtualtune.repository.GarageLogoRepository;
import com.virtualtune.repository.GarageRepository;
import com.virtualtune.repository.PlanRepository;
import com.virtualtune.security.SecurityUtils;
import com.virtualtune.security.UserPrincipal;
import com.virtualtune.service.GarageService;
import com.virtualtune.service.SubscriptionService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class GarageServiceImpl implements GarageService {

    private static final String DEFAULT_PRIMARY_COLOR = "#0213B2";
    private static final String ERR_PLAN_UPGRADE_REQUIRED = "PLAN_UPGRADE_REQUIRED";
    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#[0-9A-Fa-f]{6}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern UNSAFE_SVG_PATTERN = Pattern.compile(
            "(?i)(<script|</script|javascript:|vbscript:|data:text/html|<foreignobject|<!doctype|<!entity|\\son[a-z]+\\s*=|(?:xlink:)?href\\s*=\\s*[\"']?\\s*(?:javascript:|vbscript:|data:|https?:|//))"
    );

    private static final List<String> PLAN_DISPLAY_ORDER = List.of("STARTER", "PRO", "BUSINESS");

    private final GarageRepository garageRepository;
    private final GarageLogoRepository garageLogoRepository;
    private final PlanRepository planRepository;
    private final SubscriptionService subscriptionService;

    @Value("${virtualtune.garage.logo-max-bytes:2097152}")
    private long logoMaxBytes;

    public GarageServiceImpl(GarageRepository garageRepository,
                             GarageLogoRepository garageLogoRepository,
                             PlanRepository planRepository,
                             SubscriptionService subscriptionService) {
        this.garageRepository = garageRepository;
        this.garageLogoRepository = garageLogoRepository;
        this.planRepository = planRepository;
        this.subscriptionService = subscriptionService;
    }

    @Override
    @Transactional(readOnly = true)
    public GarageProfileResponse getCurrentGarageProfile(Integer requestedGarageId) {
        UserPrincipal principal = requireAuthenticated();
        Garage garage = resolveAccessibleGarage(principal, requestedGarageId);
        SubscriptionInfoDTO sub = subscriptionService.getSubscriptionInfo(garage.getGarageId());
        boolean canEdit = canPrincipalEdit(principal, sub);
        boolean hasCustomLogo = garageLogoRepository.existsById(garage.getGarageId());
        return GarageProfileResponse.fromEntity(garage, sub, logoMaxBytes, canEdit, hasCustomLogo);
    }

    @Override
    @Transactional
    public GarageProfileResponse updateCurrentGarageProfile(Integer requestedGarageId,
                                                            GarageProfileUpdateRequest request) {
        if (request == null) {
            throw new BadRequestException("Garage profile update payload is required.");
        }
        UserPrincipal principal = requireOwnerOrAdmin();
        Garage garage = resolveAccessibleGarage(principal, requestedGarageId);
        SubscriptionInfoDTO sub = subscriptionService.getSubscriptionInfo(garage.getGarageId());
        boolean isAdmin = isAdmin(principal);

        if (!isAdmin && sub != null && sub.isReadOnly()) {
            throw new SubscriptionReadOnlyException(
                    "SUBSCRIPTION_READ_ONLY",
                    "Your workshop subscription is expired or locked. Renew to edit profile settings."
            );
        }

        applyBasicProfileFields(garage, request);
        applyWhiteLabelSettings(garage, request, sub, isAdmin);

        Garage saved = garageRepository.save(garage);
        boolean canEdit = canPrincipalEdit(principal, sub);
        boolean hasCustomLogo = garageLogoRepository.existsById(saved.getGarageId());
        return GarageProfileResponse.fromEntity(saved, sub, logoMaxBytes, canEdit, hasCustomLogo);
    }

    @Override
    @Transactional
    public GarageProfileResponse uploadGarageLogo(Integer requestedGarageId, MultipartFile file) {
        UserPrincipal principal = requireOwnerOrAdmin();
        Garage garage = resolveAccessibleGarage(principal, requestedGarageId);
        SubscriptionInfoDTO sub = subscriptionService.getSubscriptionInfo(garage.getGarageId());
        boolean isAdmin = isAdmin(principal);

        if (!isAdmin && sub != null && sub.isReadOnly()) {
            throw new SubscriptionReadOnlyException(
                    "SUBSCRIPTION_READ_ONLY",
                    "Your workshop subscription is expired or locked. Renew to upload a logo."
            );
        }
        if (!isAdmin && sub != null && !sub.isWhiteLabelLogo()) {
            throw new SubscriptionReadOnlyException(
                    ERR_PLAN_UPGRADE_REQUIRED,
                    "Custom workshop logo upload requires an active subscription plan."
            );
        }

        ValidatedLogo validated = validateLogoFile(file);
        GarageLogo logoEntity = garageLogoRepository.findById(garage.getGarageId())
                .orElseGet(() -> new GarageLogo(garage.getGarageId(), validated.bytes(), validated.contentType()));
        logoEntity.setLogoData(validated.bytes());
        logoEntity.setContentType(validated.contentType());
        garageLogoRepository.save(logoEntity);

        garage.setLogoUrl("/api/garage/" + garage.getGarageId() + "/logo?v=" + System.currentTimeMillis());

        Garage saved = garageRepository.save(garage);
        boolean canEdit = canPrincipalEdit(principal, sub);
        return GarageProfileResponse.fromEntity(saved, sub, logoMaxBytes, canEdit, true);
    }

    @Override
    @Transactional
    public GarageProfileResponse removeGarageLogo(Integer requestedGarageId) {
        UserPrincipal principal = requireOwnerOrAdmin();
        Garage garage = resolveAccessibleGarage(principal, requestedGarageId);
        SubscriptionInfoDTO sub = subscriptionService.getSubscriptionInfo(garage.getGarageId());

        if (garageLogoRepository.existsById(garage.getGarageId())) {
            garageLogoRepository.deleteById(garage.getGarageId());
        }
        garage.setLogoUrl("/images/logo.jpg");

        Garage saved = garageRepository.save(garage);
        boolean canEdit = canPrincipalEdit(principal, sub);
        return GarageProfileResponse.fromEntity(saved, sub, logoMaxBytes, canEdit, false);
    }

    @Override
    @Transactional(readOnly = true)
    public LogoResource getGarageLogoBinary(Integer garageId) {
        if (!garageRepository.existsById(garageId)) {
            throw new ResourceNotFoundException("Garage not found: " + garageId);
        }
        GarageLogo logo = garageLogoRepository.findById(garageId)
                .orElseThrow(() -> new ResourceNotFoundException("Custom uploaded logo not found for garage: " + garageId));
        byte[] data = logo.getLogoData();
        String contentType = logo.getContentType();
        if (data == null || data.length == 0 || contentType == null || contentType.isBlank()) {
            throw new ResourceNotFoundException("Custom uploaded logo not found for garage: " + garageId);
        }
        return new LogoResource(data, contentType);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PlanDTO> getAvailablePlans() {
        return planRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()))
                .sorted(Comparator.comparingInt(this::resolvePlanOrder))
                .map(PlanDTO::fromEntity)
                .toList();
    }

    private int resolvePlanOrder(Plan plan) {
        String code = plan.getCode() != null ? plan.getCode().toUpperCase(Locale.ROOT) : "";
        int idx = PLAN_DISPLAY_ORDER.indexOf(code);
        return idx >= 0 ? idx : 99;
    }

    private void applyBasicProfileFields(Garage garage, GarageProfileUpdateRequest req) {
        if (req.getGarageName() != null) {
            String trimmed = req.getGarageName().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Workshop legal name cannot be empty.");
            }
            garage.setGarageName(truncate(trimmed, 150));
        }

        if (req.getDisplayName() != null) {
            String trimmed = req.getDisplayName().trim();
            garage.setDisplayName(trimmed.isEmpty() ? garage.getGarageName() : truncate(trimmed, 150));
        }

        if (req.getAddress() != null) {
            String trimmed = req.getAddress().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Workshop street address cannot be empty.");
            }
            garage.setAddress(truncate(trimmed, 255));
        }

        if (req.getCity() != null) {
            garage.setCity(truncate(req.getCity().trim(), 50));
        }

        if (req.getPhone() != null) {
            String trimmed = req.getPhone().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Workshop contact phone cannot be empty.");
            }
            garage.setPhone(truncate(trimmed, 20));
        }

        if (req.getEmail() != null) {
            String trimmed = req.getEmail().trim();
            if (!trimmed.isEmpty() && !EMAIL_PATTERN.matcher(trimmed).matches()) {
                throw new BadRequestException("Please enter a valid workshop email address.");
            }
            garage.setEmail(trimmed.isEmpty() ? null : truncate(trimmed, 100));
        }

        if (req.getWebsite() != null) {
            String trimmed = req.getWebsite().trim();
            garage.setWebsite(trimmed.isEmpty() ? null : truncate(trimmed, 255));
        }

        if (req.getWorkingHours() != null) {
            String trimmed = req.getWorkingHours().trim();
            garage.setWorkingHours(trimmed.isEmpty() ? null : truncate(trimmed, 120));
        }

        if (req.getDescription() != null) {
            String trimmed = req.getDescription().trim();
            garage.setDescription(trimmed.isEmpty() ? null : truncate(trimmed, 600));
        }

        if (req.getServices() != null) {
            garage.setServices(GarageBrandingDTO.serializeServices(req.getServices()));
        }
    }

    private void applyWhiteLabelSettings(Garage garage,
                                         GarageProfileUpdateRequest req,
                                         SubscriptionInfoDTO sub,
                                         boolean isAdmin) {
        if (req.getPrimaryColor() != null) {
            String requestedColor = req.getPrimaryColor().trim().toUpperCase(Locale.ROOT);
            if (!HEX_COLOR_PATTERN.matcher(requestedColor).matches()) {
                throw new BadRequestException("Brand primary color must be a valid 6-digit hex code (e.g. #0213B2).");
            }
            boolean colorAllowed = isAdmin || (sub != null && sub.isWhiteLabelColor());
            String currentEffectiveColor = (garage.getPrimaryColor() != null ? garage.getPrimaryColor() : DEFAULT_PRIMARY_COLOR)
                    .toUpperCase(Locale.ROOT);
            if (!colorAllowed && !DEFAULT_PRIMARY_COLOR.equals(requestedColor) && !currentEffectiveColor.equals(requestedColor)) {
                throw new SubscriptionReadOnlyException(
                        ERR_PLAN_UPGRADE_REQUIRED,
                        "Custom brand primary color is locked on the Starter plan. Upgrade to Pro or Business to unlock."
                );
            }
            if (colorAllowed || DEFAULT_PRIMARY_COLOR.equals(requestedColor)) {
                garage.setPrimaryColor(requestedColor);
            }
        }

        if (req.getHidePlatformBrand() != null) {
            boolean wantHide = Boolean.TRUE.equals(req.getHidePlatformBrand());
            boolean hideAllowed = isAdmin || (sub != null && sub.isHidePlatformBrand());
            if (wantHide && !hideAllowed) {
                throw new SubscriptionReadOnlyException(
                        ERR_PLAN_UPGRADE_REQUIRED,
                        "Hiding VIRTUAL TUNE branding is only available on the Business plan. Upgrade to unlock."
                );
            }
            garage.setHidePlatformBrand(wantHide && hideAllowed);
        }
    }

    private record ValidatedLogo(byte[] bytes, String contentType) {}

    private ValidatedLogo validateLogoFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select a PNG, JPG, or SVG logo file to upload.");
        }
        if (file.getSize() > logoMaxBytes) {
            throw new BadRequestException(
                    "Logo file exceeds the maximum allowed size (" + formatReadableLimit(logoMaxBytes) + ")."
            );
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Unable to read uploaded logo file.");
        }

        if (bytes.length == 0) {
            throw new BadRequestException("Uploaded logo file is empty.");
        }
        if (bytes.length > logoMaxBytes) {
            throw new BadRequestException(
                    "Logo file exceeds the maximum allowed size (" + formatReadableLimit(logoMaxBytes) + ")."
            );
        }

        if (isPng(bytes)) {
            return new ValidatedLogo(bytes, "image/png");
        }
        if (isJpeg(bytes)) {
            return new ValidatedLogo(bytes, "image/jpeg");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase(Locale.ROOT) : "";
        String declaredType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        boolean claimsSvg = originalName.endsWith(".svg") || declaredType.contains("svg");

        if (claimsSvg || looksLikeSvgText(bytes)) {
            String svgContent = new String(bytes, StandardCharsets.UTF_8);
            if (!svgContent.toLowerCase(Locale.ROOT).contains("<svg")) {
                throw new BadRequestException("Invalid SVG file: missing <svg> root element.");
            }
            if (UNSAFE_SVG_PATTERN.matcher(svgContent).find()) {
                throw new BadRequestException("SVG contains disallowed scripts or event handlers for security reasons.");
            }
            return new ValidatedLogo(bytes, "image/svg+xml");
        }

        throw new BadRequestException(
                "Unsupported file format. Please upload a valid PNG, JPG, or SVG logo image."
        );
    }

    private boolean isPng(byte[] bytes) {
        return bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A;
    }

    private boolean isJpeg(byte[] bytes) {
        return bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;
    }

    private boolean looksLikeSvgText(byte[] bytes) {
        String prefix = new String(bytes, 0, Math.min(bytes.length, 512), StandardCharsets.UTF_8).toLowerCase(Locale.ROOT);
        return prefix.contains("<svg") || (prefix.contains("<?xml") && prefix.contains("svg"));
    }

    private String formatReadableLimit(long maxBytes) {
        if (maxBytes >= 1024L * 1024L && maxBytes % (1024L * 1024L) == 0) {
            return (maxBytes / (1024L * 1024L)) + " MB";
        }
        return Math.max(1L, maxBytes / 1024L) + " KB";
    }

    private UserPrincipal requireAuthenticated() {
        UserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal == null) {
            throw new UnauthorizedException("Authentication is required to access workshop profile.");
        }
        return principal;
    }

    private UserPrincipal requireOwnerOrAdmin() {
        UserPrincipal principal = requireAuthenticated();
        String role = principal.getRole() != null ? principal.getRole().toUpperCase(Locale.ROOT) : "";
        if (!"GARAGE_OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ForbiddenException(
                    "Only Garage Owners or Platform Admins can edit workshop profile and white-label settings."
            );
        }
        return principal;
    }

    private boolean isAdmin(UserPrincipal principal) {
        return principal != null && "ADMIN".equalsIgnoreCase(principal.getRole());
    }

    private boolean canPrincipalEdit(UserPrincipal principal, SubscriptionInfoDTO sub) {
        if (principal == null) return false;
        if (isAdmin(principal)) return true;
        if (!"GARAGE_OWNER".equalsIgnoreCase(principal.getRole())) return false;
        return sub == null || !sub.isReadOnly();
    }

    private Garage resolveAccessibleGarage(UserPrincipal principal, Integer requestedGarageId) {
        boolean isAdmin = isAdmin(principal);
        if (isAdmin) {
            if (requestedGarageId != null) {
                return garageRepository.findById(requestedGarageId)
                        .orElseThrow(() -> new ResourceNotFoundException("Garage not found: " + requestedGarageId));
            }
            if (principal.getGarageId() != null) {
                return garageRepository.findById(principal.getGarageId())
                        .orElseGet(() -> garageRepository.findAll().stream().findFirst()
                                .orElseThrow(() -> new ResourceNotFoundException("No garage registered")));
            }
            return garageRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("No garage registered"));
        }

        Integer userGarageId = principal.getGarageId();
        if (userGarageId == null) {
            throw new ForbiddenException("Your account is not associated with any workshop.");
        }
        if (requestedGarageId != null && !requestedGarageId.equals(userGarageId)) {
            throw new ForbiddenException("Cannot access or modify another workshop's profile.");
        }
        return garageRepository.findById(userGarageId)
                .orElseThrow(() -> new ResourceNotFoundException("Garage not found: " + userGarageId));
    }

    private String truncate(String val, int maxLen) {
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }
}
