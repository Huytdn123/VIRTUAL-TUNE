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
public class InviteStaffResponse {
    private boolean success;
    private String message;
    private UserDTO user;
    private Long invitationId;
    private LocalDateTime expiresAt;
    private String devInviteLink;
}
