package com.virtualtune.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class AcceptInvitationRequest {
    private String token;
    private String password;
}
