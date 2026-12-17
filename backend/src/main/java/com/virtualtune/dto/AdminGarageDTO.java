package com.virtualtune.dto;

import com.virtualtune.model.Garage;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AdminGarageDTO {
    private Integer garageId;
    private String garageCode;
    private String garageName;
    private String displayName;
    private String address;
    private String city;
    private String phone;
    private String email;
    private Integer totalBays;
    private Integer activeBays;
    private Long monthlyRevenueVnd;
    private BigDecimal fitmentAccuracyRate;
    private BigDecimal rating;
    private String status;
    private String logoUrl;
    private String primaryColor;
    private String referralCode;
    private LocalDateTime createdAt;

    private long staffCount;
    private long buildsCount;
    private long quotationsCount;
    private long workOrdersCount;
    private SubscriptionInfoDTO subscription;

    public AdminGarageDTO() {}

    public static AdminGarageDTO fromEntity(Garage g, long staffCount, long buildsCount,
                                            long quotationsCount, long workOrdersCount,
                                            SubscriptionInfoDTO subscription) {
        AdminGarageDTO dto = new AdminGarageDTO();
        dto.setGarageId(g.getGarageId());
        dto.setGarageCode(g.getGarageCode());
        dto.setGarageName(g.getGarageName());
        dto.setDisplayName(g.getDisplayName());
        dto.setAddress(g.getAddress());
        dto.setCity(g.getCity());
        dto.setPhone(g.getPhone());
        dto.setEmail(g.getEmail());
        dto.setTotalBays(g.getTotalBays());
        dto.setActiveBays(g.getActiveBays());
        dto.setMonthlyRevenueVnd(g.getMonthlyRevenueVnd());
        dto.setFitmentAccuracyRate(g.getFitmentAccuracyRate());
        dto.setRating(g.getRating());
        dto.setStatus(g.getStatus());
        dto.setLogoUrl(g.getLogoUrl());
        dto.setPrimaryColor(g.getPrimaryColor());
        dto.setReferralCode(g.getReferralCode());
        dto.setCreatedAt(g.getCreatedAt());
        dto.setStaffCount(staffCount);
        dto.setBuildsCount(buildsCount);
        dto.setQuotationsCount(quotationsCount);
        dto.setWorkOrdersCount(workOrdersCount);
        dto.setSubscription(subscription);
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

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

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

    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public String getReferralCode() { return referralCode; }
    public void setReferralCode(String referralCode) { this.referralCode = referralCode; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public long getStaffCount() { return staffCount; }
    public void setStaffCount(long staffCount) { this.staffCount = staffCount; }

    public long getBuildsCount() { return buildsCount; }
    public void setBuildsCount(long buildsCount) { this.buildsCount = buildsCount; }

    public long getQuotationsCount() { return quotationsCount; }
    public void setQuotationsCount(long quotationsCount) { this.quotationsCount = quotationsCount; }

    public long getWorkOrdersCount() { return workOrdersCount; }
    public void setWorkOrdersCount(long workOrdersCount) { this.workOrdersCount = workOrdersCount; }

    public SubscriptionInfoDTO getSubscription() { return subscription; }
    public void setSubscription(SubscriptionInfoDTO subscription) { this.subscription = subscription; }
}

