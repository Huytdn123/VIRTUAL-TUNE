package com.virtualtune.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ForgotPasswordResponse {
    private boolean success;
    private String message;
    private Integer expiresInMinutes;
    private String devResetLink;

    public ForgotPasswordResponse() {
        // Default constructor for serialization
    }

    public ForgotPasswordResponse(boolean success, String message, Integer expiresInMinutes, String devResetLink) {
        this.success = success;
        this.message = message;
        this.expiresInMinutes = expiresInMinutes;
        this.devResetLink = devResetLink;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Integer getExpiresInMinutes() { return expiresInMinutes; }
    public void setExpiresInMinutes(Integer expiresInMinutes) { this.expiresInMinutes = expiresInMinutes; }

    public String getDevResetLink() { return devResetLink; }
    public void setDevResetLink(String devResetLink) { this.devResetLink = devResetLink; }
}
