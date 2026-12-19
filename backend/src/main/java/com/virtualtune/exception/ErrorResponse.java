package com.virtualtune.exception;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ErrorResponse {
    private int status;
    private String error;
    private String code;
    private String message;
    private Long retryAfterSeconds;
    private Integer failedAttempts;
    private String email;

    public ErrorResponse(int status, String error, String message) {
        this.status = status;
        this.error = error;
        this.code = error;
        this.message = message;
    }
}
