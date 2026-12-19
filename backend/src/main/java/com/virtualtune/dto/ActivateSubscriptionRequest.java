package com.virtualtune.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public class ActivateSubscriptionRequest {
    @NotBlank(message = "Plan code is required")
    private String planCode;

    private String billingCycle = "MONTHLY"; // MONTHLY or ANNUAL

    @Min(value = 1, message = "Duration months must be >= 1")
    private Integer durationMonths;

    private Boolean extendExisting = Boolean.TRUE;

    public String getPlanCode() { return planCode; }
    public void setPlanCode(String planCode) { this.planCode = planCode; }

    public String getBillingCycle() { return billingCycle; }
    public void setBillingCycle(String billingCycle) { this.billingCycle = billingCycle; }

    public Integer getDurationMonths() { return durationMonths; }
    public void setDurationMonths(Integer durationMonths) { this.durationMonths = durationMonths; }

    public Boolean getExtendExisting() { return extendExisting; }
    public void setExtendExisting(Boolean extendExisting) { this.extendExisting = extendExisting; }
}

