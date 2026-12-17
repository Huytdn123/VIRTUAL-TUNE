package com.virtualtune.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class AdminPlanRequest {
    @NotBlank(message = "Plan code is required")
    private String code;

    @NotBlank(message = "Plan name is required")
    private String name;

    @NotNull(message = "Monthly price (VND) is required")
    @Min(value = 0, message = "Monthly price (VND) must be >= 0")
    private Long monthlyPriceVnd;

    @NotNull(message = "Annual price (VND) is required")
    @Min(value = 0, message = "Annual price (VND) must be >= 0")
    private Long annualPriceVnd;

    private Integer maxUsers;
    private Integer maxBays;
    private Integer maxBuilds;
    private String crmLevel = "BASIC";
    private Boolean whiteLabelLogo = Boolean.TRUE;
    private Boolean whiteLabelColor = Boolean.FALSE;
    private Boolean hidePlatformBrand = Boolean.FALSE;
    private Boolean exportImage = Boolean.TRUE;
    private Boolean exportVideo360 = Boolean.FALSE;
    private Boolean active = Boolean.TRUE;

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
}

