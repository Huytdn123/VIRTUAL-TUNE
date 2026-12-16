package com.virtualtune.exception;

/**
 * Thrown when a garage's subscription is EXPIRED or LOCKED and a write operation is attempted.
 */
public class SubscriptionReadOnlyException extends RuntimeException {
    private static final long serialVersionUID = 1L;
    private final String errorCode;

    public SubscriptionReadOnlyException(String errorCode, String message) {
        super(message);
        this.errorCode = errorCode != null ? errorCode : "SUBSCRIPTION_EXPIRED";
    }

    public String getErrorCode() {
        return errorCode;
    }
}
