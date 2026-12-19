package com.virtualtune.dto;

import com.virtualtune.model.Plan;

/**
 * Subscription Plan comparison DTO exposed for tier upgrade guidance.
 */
public class PlanDTO {
    private Integer planId;
    private String code;
    private String name;
    private Long monthlyPriceVnd;
    private Long annualPriceVnd;
    private Integer maxUsers;
    private Integer maxBays;
    private Integer maxBuilds;
    private String crmLevel;
    private boolean whiteLabelLogo;
    private boolean whiteLabelColor;
    private boolean hidePlatformBrand;
    private boolean exportImage;
    private boolean exportVideo360;

    public PlanDTO() {
        // Default constructor
    }

    public static PlanDTO fromEntity(Plan plan) {
        if (plan == null) return null;
        PlanDTO dto = new PlanDTO();
        dto.setPlanId(plan.getPlanId());
        dto.setCode(plan.getCode());
        dto.setName(plan.getName());
        dto.setMonthlyPriceVnd(plan.getMonthlyPriceVnd());
        dto.setAnnualPriceVnd(plan.getAnnualPriceVnd());
        dto.setMaxUsers(plan.getMaxUsers());
        dto.setMaxBays(plan.getMaxBays());
        dto.setMaxBuilds(plan.getMaxBuilds());
        dto.setCrmLevel(plan.getCrmLevel());
        dto.setWhiteLabelLogo(Boolean.TRUE.equals(plan.getWhiteLabelLogo()));
        dto.setWhiteLabelColor(Boolean.TRUE.equals(plan.getWhiteLabelColor()));
        dto.setHidePlatformBrand(Boolean.TRUE.equals(plan.getHidePlatformBrand()));
        dto.setExportImage(Boolean.TRUE.equals(plan.getExportImage()));
        dto.setExportVideo360(Boolean.TRUE.equals(plan.getExportVideo360()));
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
