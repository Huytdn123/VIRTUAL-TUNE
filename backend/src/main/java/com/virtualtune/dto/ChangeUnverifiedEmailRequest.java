package com.virtualtune.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ChangeUnverifiedEmailRequest {
    private String oldEmail;
    private String newEmail;
    private String password;
    private String frontendOrigin;
}
