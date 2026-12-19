package com.virtualtune.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UpdateUserStatusRequest {
    private String status;
    private Long handoverRecipientUserId;
    private Boolean confirmHandover;
}
