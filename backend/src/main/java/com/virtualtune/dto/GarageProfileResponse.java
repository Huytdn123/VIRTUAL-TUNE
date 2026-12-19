package com.virtualtune.dto;

import com.virtualtune.model.Garage;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Full response DTO for Garage Profile & White-label Configuration page.
 */
public class GarageProfileResponse {
    private static final String DEFAULT_PRIMARY_COLOR = "#0213B2";

    private Integer garageId;
    private String garageCode;
    private String garageName;
    private String displayName;
    private String logoUrl;
    private boolean hasCustomLogo;
    private String primaryColor;
    private boolean hidePlatformBrand;
    private String address;
    private String city;
    private String phone;
    private String email;
    private String website;
    private String workingHours;
    private String description;
    private List<String> services = new ArrayList<>();
    private Integer totalBays;
    private Integer activeBays;
    private Long monthlyRevenueVnd;
    private BigDecimal fitmentAccuracyRate;
    private BigDecimal rating;
    private String status;
    private String referralCode;
    private LocalDateTime createdAt;
    private SubscriptionInfoDTO subscription;
    private long logoMaxBytes;
    private boolean canEdit;

    public GarageProfileResponse() {
        // Default constructor for serialization
    }

    public static GarageProfileResponse fromEntity(Garage garage,
                                                   SubscriptionInfoDTO subscription,
                                                   long logoMaxBytes,
                                                   boolean canEdit,
                                                   boolean hasCustomLogo) {
        if (garage == null) return null;
        GarageProfileResponse dto = new GarageProfileResponse();
        dto.setGarageId(garage.getGarageId());
        dto.setGarageCode(garage.getGarageCode());
        dto.setGarageName(garage.getGarageName());
        dto.setDisplayName(garage.getDisplayName());
        dto.setLogoUrl(garage.getLogoUrl());
        dto.setHasCustomLogo(hasCustomLogo);
        dto.setAddress(garage.getAddress());
        dto.setCity(garage.getCity());
        dto.setPhone(garage.getPhone());
        dto.setEmail(garage.getEmail());
        dto.setWebsite(garage.getWebsite());
        dto.setWorkingHours(garage.getWorkingHours());
        dto.setDescription(garage.getDescription());
        dto.setServices(GarageBrandingDTO.parseServices(garage.getServices()));
        dto.setTotalBays(garage.getTotalBays());
        dto.setActiveBays(garage.getActiveBays());
        dto.setMonthlyRevenueVnd(garage.getMonthlyRevenueVnd());
        dto.setFitmentAccuracyRate(garage.getFitmentAccuracyRate());
        dto.setRating(garage.getRating());
        dto.setStatus(garage.getStatus());
        dto.setReferralCode(garage.getReferralCode());
        dto.setCreatedAt(garage.getCreatedAt());
        dto.setSubscription(subscription);
        dto.setLogoMaxBytes(logoMaxBytes);
        dto.setCanEdit(canEdit);

        boolean allowColor = subscription == null || subscription.isWhiteLabelColor();
        boolean allowHideBrand = subscription != null && subscription.isHidePlatformBrand();
        dto.setPrimaryColor(allowColor ? garage.getPrimaryColor() : DEFAULT_PRIMARY_COLOR);
        dto.setHidePlatformBrand(allowHideBrand && Boolean.TRUE.equals(garage.getHidePlatformBrand()));
        return dto;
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

    public boolean isHasCustomLogo() { return hasCustomLogo; }
    public void setHasCustomLogo(boolean hasCustomLogo) { this.hasCustomLogo = hasCustomLogo; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public boolean isHidePlatformBrand() { return hidePlatformBrand; }
    public void setHidePlatformBrand(boolean hidePlatformBrand) { this.hidePlatformBrand = hidePlatformBrand; }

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

    public Integer getTotalBays() { return totalBays; }
    public void setTotalBays(Integer totalBays) { this.totalBays = totalBays; }

    public Integer getActiveBays() { return activeBays; }
    public void setActiveBays(Integer activeBays) { this.activeBays = activeBays; }

    public Long getMonthlyRevenueVnd() { return monthlyRevenueVnd; }
    public void setMonthlyRevenueVnd(Long monthlyRevenueVnd) { this.monthlyRevenueVnd = monthlyRevenueVnd; }

    public BigDecimal getFitmentAccuracyRate() { return fitmentAccuracyRate; }
    public void setFitmentAccuracyRate(BigDecimal fitmentAccuracyRate) { this.fitmentAccuracyRate = fitmentAccuracyRate; }

    public BigDecimal getRating() { return rating; }
    public void setRating(BigDecimal rating) { this.rating = rating; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReferralCode() { return referralCode; }
    public void setReferralCode(String referralCode) { this.referralCode = referralCode; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public SubscriptionInfoDTO getSubscription() { return subscription; }
    public void setSubscription(SubscriptionInfoDTO subscription) { this.subscription = subscription; }

    public long getLogoMaxBytes() { return logoMaxBytes; }
    public void setLogoMaxBytes(long logoMaxBytes) { this.logoMaxBytes = logoMaxBytes; }

    public boolean isCanEdit() { return canEdit; }
    public void setCanEdit(boolean canEdit) { this.canEdit = canEdit; }
}
