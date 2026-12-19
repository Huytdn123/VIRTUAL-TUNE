package com.virtualtune.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.io.Serial;

@Getter
public class ApiBusinessException extends RuntimeException {
    @Serial
    private static final long serialVersionUID = 1L;
    private final HttpStatus httpStatus;
    private final String errorCode;
    private final Long retryAfterSeconds;
    private final Integer failedAttempts;
    private final String email;

    public ApiBusinessException(HttpStatus httpStatus, String errorCode, String message) {
        this(httpStatus, errorCode, message, null, null, null);
    }

    public ApiBusinessException(HttpStatus httpStatus, String errorCode, String message,
                                Long retryAfterSeconds, Integer failedAttempts, String email) {
        super(message);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
        this.retryAfterSeconds = retryAfterSeconds;
        this.failedAttempts = failedAttempts;
        this.email = email;
    }

    public static ApiBusinessException withEmail(HttpStatus status, String code, String message, String email) {
        return new ApiBusinessException(status, code, message, null, null, email);
    }

    public static ApiBusinessException rateLimited(String code, String message, long retryAfterSeconds) {
        return new ApiBusinessException(HttpStatus.TOO_MANY_REQUESTS, code, message, retryAfterSeconds, null, null);
    }

    public static ApiBusinessException loginAttemptFailed(String code, String message, int failedAttempts, Long retryAfterSeconds) {
        HttpStatus status = retryAfterSeconds != null && retryAfterSeconds > 0
                ? HttpStatus.TOO_MANY_REQUESTS
                : HttpStatus.UNAUTHORIZED;
        return new ApiBusinessException(status, code, message, retryAfterSeconds, failedAttempts, null);
    }
}
