package com.virtualtune.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class RegisterGarageRequest {
    private String garageName;
    private String ownerFullName;
    private String email;
    private String phone;
    private String address;
    private String password;
    private Boolean acceptedTerms;
    private String frontendOrigin;
}
