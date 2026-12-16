package com.virtualtune.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Subscription Plan entity defining SaaS tier pricing, quotas, and feature flags.
 * Tiers: STARTER (499k), PRO (899k), BUSINESS (1,490k).
 * Null maxUsers / maxBays / maxBuilds denotes unlimited.
 */
@Entity
@Table(name = "Plans")
public class Plan {
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "plan_id")
    private Integer planId;

    @Column(name = "code", unique = true, nullable = false, length = 30)
    private String code;

    @Column(name = "name", nullable = false, length = 80)
    private String name;

    @Column(name = "monthly_price_vnd", nullable = false)
    private Long monthlyPriceVnd;

    @Column(name = "annual_price_vnd", nullable = false)
    private Long annualPriceVnd;

    @Column(name = "max_users")
    private Integer maxUsers;

    @Column(name = "max_bays")
    private Integer maxBays;

    @Column(name = "max_builds")
    private Integer maxBuilds;

    @Column(name = "crm_level", nullable = false, length = 20)
    private String crmLevel = "BASIC"; // BASIC, FULL

    @Column(name = "white_label_logo", nullable = false)
    private Boolean whiteLabelLogo = true;

    @Column(name = "white_label_color", nullable = false)
    private Boolean whiteLabelColor = false;

    @Column(name = "hide_platform_brand", nullable = false)
    private Boolean hidePlatformBrand = false;

    @Column(name = "export_image", nullable = false)
    private Boolean exportImage = true;

    @Column(name = "export_video_360", nullable = false)
    private Boolean exportVideo360 = false;

    @Column(name = "active", nullable = false)
    private Boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now(VN_ZONE);

    public Plan() {
        // Default constructor for JPA
    }

    public Plan(String code, String name, Long monthlyPriceVnd, Long annualPriceVnd) {
        this.code = code;
        this.name = name;
        this.monthlyPriceVnd = monthlyPriceVnd;
        this.annualPriceVnd = annualPriceVnd;
        this.active = true;
        this.createdAt = LocalDateTime.now(VN_ZONE);
    }

    public Plan withQuotas(Integer maxUsers, Integer maxBays, Integer maxBuilds, String crmLevel) {
        this.maxUsers = maxUsers;
        this.maxBays = maxBays;
        this.maxBuilds = maxBuilds;
        this.crmLevel = crmLevel;
        return this;
    }

    public Plan withFeatures(boolean whiteLabelLogo, boolean whiteLabelColor, boolean hidePlatformBrand,
                             boolean exportImage, boolean exportVideo360) {
        this.whiteLabelLogo = whiteLabelLogo;
        this.whiteLabelColor = whiteLabelColor;
        this.hidePlatformBrand = hidePlatformBrand;
        this.exportImage = exportImage;
        this.exportVideo360 = exportVideo360;
        return this;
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
}
