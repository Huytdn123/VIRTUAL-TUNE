package com.virtualtune.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UpgradePlanRequest {
    private String targetPlanCode;
    private String billingCycle;
    private String contactNote;
}
