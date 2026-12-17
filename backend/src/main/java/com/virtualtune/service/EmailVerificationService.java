package com.virtualtune.service;

import com.virtualtune.dto.*;
import com.virtualtune.model.User;

public interface EmailVerificationService {
    String createAndSendVerificationToken(User user, String frontendOrigin);

    TokenValidationResponse validateToken(String rawToken);

    LoginResponse verifyEmailToken(String rawToken);

    RegisterGarageResponse resendVerificationEmail(ResendVerificationRequest request, String clientIp);

    RegisterGarageResponse changeUnverifiedEmail(ChangeUnverifiedEmailRequest request, String clientIp);

    UserDTO adminVerifyUserManually(Long userId);

    int purgeExpiredUnverifiedAccounts();
}
