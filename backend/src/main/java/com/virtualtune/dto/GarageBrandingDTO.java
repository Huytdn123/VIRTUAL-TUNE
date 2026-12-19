package com.virtualtune.dto;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.virtualtune.model.Garage;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Public/customer-safe workshop branding and profile summary DTO.
 * Applies plan-level white-label feature gating when subscription info is supplied.
 */
public class GarageBrandingDTO {
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String DEFAULT_PRIMARY_COLOR = "#0213B2";

    private Integer garageId;
    private String garageCode;
    private String garageName;
    private String displayName;
    private String logoUrl;
    private String primaryColor;
    private boolean hidePlatformBrand;
    private boolean whiteLabelLogoAllowed = true;
    private boolean whiteLabelColorAllowed = false;
    private boolean hidePlatformBrandAllowed = false;
    private String planCode;
    private String status;
    private String referralCode;
    private String address;
    private String city;
    private String phone;
    private String email;
    private String website;
    private String workingHours;
    private String description;
    private List<String> services = new ArrayList<>();

    public GarageBrandingDTO() {
        // Default constructor for serialization
    }

    public static GarageBrandingDTO fromEntity(Garage garage) {
        return fromEntity(garage, null);
    }

    public static GarageBrandingDTO fromEntity(Garage garage, SubscriptionInfoDTO sub) {
        if (garage == null) return null;
        GarageBrandingDTO dto = new GarageBrandingDTO();
        dto.setGarageId(garage.getGarageId());
        dto.setGarageCode(garage.getGarageCode());
        dto.setGarageName(garage.getGarageName());
        dto.setDisplayName(garage.getDisplayName());
        dto.setStatus(garage.getStatus());
        dto.setReferralCode(garage.getReferralCode());
        dto.setAddress(garage.getAddress());
        dto.setCity(garage.getCity());
        dto.setPhone(garage.getPhone());
        dto.setEmail(garage.getEmail());
        dto.setWebsite(garage.getWebsite());
        dto.setWorkingHours(garage.getWorkingHours());
        dto.setDescription(garage.getDescription());
        dto.setServices(parseServices(garage.getServices()));

        if (sub != null) {
            dto.setPlanCode(sub.getPlanCode());
            dto.setWhiteLabelLogoAllowed(sub.isWhiteLabelLogo());
            dto.setWhiteLabelColorAllowed(sub.isWhiteLabelColor());
            dto.setHidePlatformBrandAllowed(sub.isHidePlatformBrand());
            dto.setLogoUrl(sub.isWhiteLabelLogo() ? garage.getLogoUrl() : null);
            dto.setPrimaryColor(sub.isWhiteLabelColor() ? garage.getPrimaryColor() : DEFAULT_PRIMARY_COLOR);
            dto.setHidePlatformBrand(sub.isHidePlatformBrand() && Boolean.TRUE.equals(garage.getHidePlatformBrand()));
        } else {
            dto.setLogoUrl(garage.getLogoUrl());
            dto.setPrimaryColor(garage.getPrimaryColor());
            dto.setHidePlatformBrand(Boolean.TRUE.equals(garage.getHidePlatformBrand()));
        }
        return dto;
    }

    public static List<String> parseServices(String rawServices) {
        if (rawServices == null || rawServices.isBlank()) {
            return new ArrayList<>();
        }
        String trimmed = rawServices.trim();
        if (trimmed.startsWith("[")) {
            try {
                List<String> parsed = MAPPER.readValue(trimmed, new TypeReference<List<String>>() {});
                return sanitizeServiceList(parsed);
            } catch (Exception ignored) {
                // Fall back to delimiter split
            }
        }
        return sanitizeServiceList(Arrays.asList(trimmed.split("[,\\n]")));
    }

    public static String serializeServices(List<String> services) {
        List<String> cleaned = sanitizeServiceList(services);
        try {
            return MAPPER.writeValueAsString(cleaned);
        } catch (Exception e) {
            return "[]";
        }
    }

    public static List<String> sanitizeServiceList(List<String> input) {
        if (input == null) return new ArrayList<>();
        List<String> result = new ArrayList<>();
        for (String item : input) {
            if (item == null) continue;
            String clean = item.trim();
            if (!clean.isEmpty() && !result.contains(clean)) {
                result.add(clean.length() > 80 ? clean.substring(0, 80) : clean);
            }
            if (result.size() >= 15) break;
        }
        return result;
    }

    public Integer getGarageId() { return garageId; }
    public void setGarageId(Integer garageId) { this.garageId = garageId; }

    public String getGarageCode() { return garageCode; }
    public void setGarageCode(String garageCode) { this.garageCode = garageCode; }

    public String getGarageName() { return garageName; }
    public void setGarageName(String garageName) { this.garageName = garageName; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public boolean isHidePlatformBrand() { return hidePlatformBrand; }
    public void setHidePlatformBrand(boolean hidePlatformBrand) { this.hidePlatformBrand = hidePlatformBrand; }

    public boolean isWhiteLabelLogoAllowed() { return whiteLabelLogoAllowed; }
    public void setWhiteLabelLogoAllowed(boolean whiteLabelLogoAllowed) { this.whiteLabelLogoAllowed = whiteLabelLogoAllowed; }

    public boolean isWhiteLabelColorAllowed() { return whiteLabelColorAllowed; }
    public void setWhiteLabelColorAllowed(boolean whiteLabelColorAllowed) { this.whiteLabelColorAllowed = whiteLabelColorAllowed; }

    public boolean isHidePlatformBrandAllowed() { return hidePlatformBrandAllowed; }
    public void setHidePlatformBrandAllowed(boolean hidePlatformBrandAllowed) { this.hidePlatformBrandAllowed = hidePlatformBrandAllowed; }

    public String getPlanCode() { return planCode; }
    public void setPlanCode(String planCode) { this.planCode = planCode; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReferralCode() { return referralCode; }
    public void setReferralCode(String referralCode) { this.referralCode = referralCode; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public String getWorkingHours() { return workingHours; }
    public void setWorkingHours(String workingHours) { this.workingHours = workingHours; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<String> getServices() { return services; }
    public void setServices(List<String> services) { this.services = services; }
}
