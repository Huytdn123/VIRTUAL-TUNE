package com.virtualtune.service;

import com.virtualtune.dto.ForgotPasswordRequest;
import com.virtualtune.dto.ForgotPasswordResponse;
import com.virtualtune.dto.ResetPasswordRequest;

public interface PasswordResetService {
    ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request);
    void resetPassword(ResetPasswordRequest request);
    void deleteTokensForUser(Long userId);
}
