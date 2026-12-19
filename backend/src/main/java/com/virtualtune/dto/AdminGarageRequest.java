package com.virtualtune.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public class AdminGarageRequest {
    private String garageCode;

    @NotBlank(message = "Garage name is required")
    private String garageName;

    private String displayName;

    @NotBlank(message = "Garage address is required")
    private String address;

    private String city;

    @NotBlank(message = "Garage phone number is required")
    private String phone;

    private String email;

    @Min(value = 1, message = "Total bays must be >= 1")
    private Integer totalBays;

    @Min(value = 0, message = "Active bays must be >= 0")
    private Integer activeBays;

    private String status;
    private String primaryColor;
    private String logoUrl;
    private String referralCode;

    // Optional initial subscription config on creation: "TRIAL" (default) or planCode ("STARTER", "PRO", "BUSINESS")
    private String initialPlanCode;
    private String initialBillingCycle;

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

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }

    public String getReferralCode() { return referralCode; }
    public void setReferralCode(String referralCode) { this.referralCode = referralCode; }

    public String getInitialPlanCode() { return initialPlanCode; }
    public void setInitialPlanCode(String initialPlanCode) { this.initialPlanCode = initialPlanCode; }

    public String getInitialBillingCycle() { return initialBillingCycle; }
    public void setInitialBillingCycle(String initialBillingCycle) { this.initialBillingCycle = initialBillingCycle; }
}

