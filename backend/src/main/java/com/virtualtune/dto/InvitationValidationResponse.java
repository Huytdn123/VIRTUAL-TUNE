package com.virtualtune.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class InvitationValidationResponse {
    private boolean valid;
    private String email;
    private String fullName;
    private String garageName;
    private String role;
    private String workGroup;
    private LocalDateTime expiresAt;
    private String message;
}
