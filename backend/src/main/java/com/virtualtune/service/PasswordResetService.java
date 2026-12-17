package com.virtualtune.service;

import com.virtualtune.dto.ForgotPasswordRequest;
import com.virtualtune.dto.ForgotPasswordResponse;
import com.virtualtune.dto.ResetPasswordRequest;
import com.virtualtune.dto.TokenValidationResponse;

public interface PasswordResetService {
    ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request);

    ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request, String clientIp);

    ForgotPasswordResponse sendDirectResetForStaff(Long staffUserId, String frontendOrigin);

    TokenValidationResponse validateResetToken(String rawToken);

    String resetPassword(ResetPasswordRequest request);

    void deleteTokensForUser(Long userId);
}
