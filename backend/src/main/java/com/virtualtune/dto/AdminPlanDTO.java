package com.virtualtune.dto;

import com.virtualtune.model.Plan;
import java.time.LocalDateTime;

public class AdminPlanDTO {
    private Integer planId;
    private String code;
    private String name;
    private Long monthlyPriceVnd;
    private Long annualPriceVnd;
    private Integer maxUsers;
    private Integer maxBays;
    private Integer maxBuilds;
    private String crmLevel;
    private Boolean whiteLabelLogo;
    private Boolean whiteLabelColor;
    private Boolean hidePlatformBrand;
    private Boolean exportImage;
    private Boolean exportVideo360;
    private Boolean active;
    private LocalDateTime createdAt;

    private long activeGarageCount;
    private long trialGarageCount;

    public AdminPlanDTO() {}

    public static AdminPlanDTO fromEntity(Plan plan, long activeGarageCount, long trialGarageCount) {
        AdminPlanDTO dto = new AdminPlanDTO();
        dto.setPlanId(plan.getPlanId());
        dto.setCode(plan.getCode());
        dto.setName(plan.getName());
        dto.setMonthlyPriceVnd(plan.getMonthlyPriceVnd());
        dto.setAnnualPriceVnd(plan.getAnnualPriceVnd());
        dto.setMaxUsers(plan.getMaxUsers());
        dto.setMaxBays(plan.getMaxBays());
        dto.setMaxBuilds(plan.getMaxBuilds());
        dto.setCrmLevel(plan.getCrmLevel());
        dto.setWhiteLabelLogo(plan.getWhiteLabelLogo());
        dto.setWhiteLabelColor(plan.getWhiteLabelColor());
        dto.setHidePlatformBrand(plan.getHidePlatformBrand());
        dto.setExportImage(plan.getExportImage());
        dto.setExportVideo360(plan.getExportVideo360());
        dto.setActive(plan.getActive());
        dto.setCreatedAt(plan.getCreatedAt());
        dto.setActiveGarageCount(activeGarageCount);
        dto.setTrialGarageCount(trialGarageCount);
        return dto;
    }

    public Integer getPlanId() { return planId; }
    public void setPlanId(Integer planId) { this.planId = planId; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Long getMonthlyPriceVnd() { return monthlyPriceVnd; }
    public void setMonthlyPriceVnd(Long monthlyPriceVnd) { this.monthlyPriceVnd = monthlyPriceVnd; }

    public Long getAnnualPriceVnd() { return annualPriceVnd; }
    public void setAnnualPriceVnd(Long annualPriceVnd) { this.annualPriceVnd = annualPriceVnd; }

    public Integer getMaxUsers() { return maxUsers; }
    public void setMaxUsers(Integer maxUsers) { this.maxUsers = maxUsers; }

    public Integer getMaxBays() { return maxBays; }
    public void setMaxBays(Integer maxBays) { this.maxBays = maxBays; }

    public Integer getMaxBuilds() { return maxBuilds; }
    public void setMaxBuilds(Integer maxBuilds) { this.maxBuilds = maxBuilds; }

    public String getCrmLevel() { return crmLevel; }
    public void setCrmLevel(String crmLevel) { this.crmLevel = crmLevel; }

    public Boolean getWhiteLabelLogo() { return whiteLabelLogo; }
    public void setWhiteLabelLogo(Boolean whiteLabelLogo) { this.whiteLabelLogo = whiteLabelLogo; }

    public Boolean getWhiteLabelColor() { return whiteLabelColor; }
    public void setWhiteLabelColor(Boolean whiteLabelColor) { this.whiteLabelColor = whiteLabelColor; }

    public Boolean getHidePlatformBrand() { return hidePlatformBrand; }
    public void setHidePlatformBrand(Boolean hidePlatformBrand) { this.hidePlatformBrand = hidePlatformBrand; }

    public Boolean getExportImage() { return exportImage; }
    public void setExportImage(Boolean exportImage) { this.exportImage = exportImage; }

    public Boolean getExportVideo360() { return exportVideo360; }
    public void setExportVideo360(Boolean exportVideo360) { this.exportVideo360 = exportVideo360; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public long getActiveGarageCount() { return activeGarageCount; }
    public void setActiveGarageCount(long activeGarageCount) { this.activeGarageCount = activeGarageCount; }

    public long getTrialGarageCount() { return trialGarageCount; }
    public void setTrialGarageCount(long trialGarageCount) { this.trialGarageCount = trialGarageCount; }
}

