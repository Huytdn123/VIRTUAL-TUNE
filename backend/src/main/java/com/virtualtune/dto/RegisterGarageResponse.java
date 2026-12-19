package com.virtualtune.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class RegisterGarageResponse {
    private boolean success;
    private boolean requiresVerification;
    private String message;
    private String email;
    private String garageName;
    private Integer expiresInHours;
    private String devVerificationLink;
}
