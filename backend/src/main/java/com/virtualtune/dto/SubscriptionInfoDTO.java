package com.virtualtune.dto;

import com.virtualtune.model.Plan;
import com.virtualtune.model.Subscription;
import java.time.LocalDateTime;

public class SubscriptionInfoDTO {
    private Long subscriptionId;
    private String planCode;
    private String planName;
    private String billingCycle;
    private String status;
    private String effectiveStatus;
    private boolean readOnly;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private long daysRemaining;

    private Integer maxUsers;
    private Integer maxBays;
    private Integer maxBuilds;
    private String crmLevel;
    private boolean whiteLabelLogo;
    private boolean whiteLabelColor;
    private boolean hidePlatformBrand;
    private boolean exportImage;
    private boolean exportVideo360;

    public SubscriptionInfoDTO() {
        // Default constructor for serialization
    }

    public static SubscriptionInfoDTO fromEntity(Subscription sub, boolean garageLocked) {
        if (sub == null) return null;
        SubscriptionInfoDTO dto = new SubscriptionInfoDTO();
        dto.setSubscriptionId(sub.getSubscriptionId());
        dto.setBillingCycle(sub.getBillingCycle());
        dto.setStatus(sub.getStatus());

        String effective = garageLocked ? "LOCKED" : sub.getEffectiveStatus();
        dto.setEffectiveStatus(effective);
        dto.setReadOnly(garageLocked || sub.isReadOnly());
        dto.setStartDate(sub.getStartDate());
        dto.setEndDate(sub.getEndDate());
        dto.setDaysRemaining(garageLocked ? 0L : sub.getDaysRemaining());

        Plan plan = sub.getPlan();
        if (plan != null) {
            dto.setPlanCode(plan.getCode());
            dto.setPlanName(plan.getName());
            dto.setMaxUsers(plan.getMaxUsers());
            dto.setMaxBays(plan.getMaxBays());
            dto.setMaxBuilds(plan.getMaxBuilds());
            dto.setCrmLevel(plan.getCrmLevel());
            dto.setWhiteLabelLogo(Boolean.TRUE.equals(plan.getWhiteLabelLogo()));
            dto.setWhiteLabelColor(Boolean.TRUE.equals(plan.getWhiteLabelColor()));
            dto.setHidePlatformBrand(Boolean.TRUE.equals(plan.getHidePlatformBrand()));
            dto.setExportImage(Boolean.TRUE.equals(plan.getExportImage()));
            dto.setExportVideo360(Boolean.TRUE.equals(plan.getExportVideo360()));
        }
        return dto;
    }

    public Long getSubscriptionId() { return subscriptionId; }
    public void setSubscriptionId(Long subscriptionId) { this.subscriptionId = subscriptionId; }

    public String getPlanCode() { return planCode; }
    public void setPlanCode(String planCode) { this.planCode = planCode; }

    public String getPlanName() { return planName; }
    public void setPlanName(String planName) { this.planName = planName; }

    public String getBillingCycle() { return billingCycle; }
    public void setBillingCycle(String billingCycle) { this.billingCycle = billingCycle; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getEffectiveStatus() { return effectiveStatus; }
    public void setEffectiveStatus(String effectiveStatus) { this.effectiveStatus = effectiveStatus; }

    public boolean isReadOnly() { return readOnly; }
    public void setReadOnly(boolean readOnly) { this.readOnly = readOnly; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public long getDaysRemaining() { return daysRemaining; }
    public void setDaysRemaining(long daysRemaining) { this.daysRemaining = daysRemaining; }

    public Integer getMaxUsers() { return maxUsers; }
    public void setMaxUsers(Integer maxUsers) { this.maxUsers = maxUsers; }

    public Integer getMaxBays() { return maxBays; }
    public void setMaxBays(Integer maxBays) { this.maxBays = maxBays; }

    public Integer getMaxBuilds() { return maxBuilds; }
    public void setMaxBuilds(Integer maxBuilds) { this.maxBuilds = maxBuilds; }

    public String getCrmLevel() { return crmLevel; }
    public void setCrmLevel(String crmLevel) { this.crmLevel = crmLevel; }

    public boolean isWhiteLabelLogo() { return whiteLabelLogo; }
    public void setWhiteLabelLogo(boolean whiteLabelLogo) { this.whiteLabelLogo = whiteLabelLogo; }

    public boolean isWhiteLabelColor() { return whiteLabelColor; }
    public void setWhiteLabelColor(boolean whiteLabelColor) { this.whiteLabelColor = whiteLabelColor; }

    public boolean isHidePlatformBrand() { return hidePlatformBrand; }
    public void setHidePlatformBrand(boolean hidePlatformBrand) { this.hidePlatformBrand = hidePlatformBrand; }

    public boolean isExportImage() { return exportImage; }
    public void setExportImage(boolean exportImage) { this.exportImage = exportImage; }

    public boolean isExportVideo360() { return exportVideo360; }
    public void setExportVideo360(boolean exportVideo360) { this.exportVideo360 = exportVideo360; }
}
