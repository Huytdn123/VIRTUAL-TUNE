package com.virtualtune.dto;

public class ForgotPasswordRequest {
    private String email;
    private String frontendOrigin;

    public ForgotPasswordRequest() {
        // Default constructor for serialization
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFrontendOrigin() { return frontendOrigin; }
    public void setFrontendOrigin(String frontendOrigin) { this.frontendOrigin = frontendOrigin; }
}
