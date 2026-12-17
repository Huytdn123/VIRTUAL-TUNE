package com.virtualtune.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class InviteStaffRequest {
    private String fullName;
    private String email;
    private String role;
    private String workGroup;
    private String frontendOrigin;
}
