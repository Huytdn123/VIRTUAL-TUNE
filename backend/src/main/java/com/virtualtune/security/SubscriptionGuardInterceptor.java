package com.virtualtune.security;

import com.virtualtune.exception.SubscriptionReadOnlyException;
import com.virtualtune.service.SubscriptionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Set;

/**
 * Central subscription guard blocking mutating API requests when a garage's
 * subscription is EXPIRED or LOCKED (read-only mode per ADM-04).
 */
@Component
public class SubscriptionGuardInterceptor implements HandlerInterceptor {

    private static final Set<String> READ_ONLY_METHODS = Set.of("GET", "HEAD", "OPTIONS");
    private static final Set<String> EXCLUDED_PREFIXES = Set.of(
            "/api/auth/login",
            "/api/auth/logout",
            "/api/auth/me",
            "/api/auth/register-garage",
            "/api/auth/check-email",
            "/api/auth/verify-email",
            "/api/auth/resend-verification",
            "/api/auth/change-unverified-email",
            "/api/auth/forgot-password",
            "/api/auth/reset-password",
            "/api/auth/invitations/",
            "/api/auth/users/",
            "/api/subscriptions/upgrade-request",
            "/api/user/",
            "/api/admin/",
            "/api/fitment",
            "/api/quotations/calculate",
            "/api/health"
    );

    private final SubscriptionService subscriptionService;

    public SubscriptionGuardInterceptor(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String method = request.getMethod();
        if (method == null || READ_ONLY_METHODS.contains(method.toUpperCase())) {
            return true;
        }

        String path = request.getRequestURI();
        if (path == null || !path.startsWith("/api/") || isExcludedPath(path)) {
            return true;
        }

        UserPrincipal currentUser = SecurityUtils.getCurrentUser();
        if (currentUser == null || SecurityUtils.isAdmin()) {
            return true;
        }

        Integer garageId = currentUser.getGarageId();
        if (garageId != null && subscriptionService.isGarageReadOnly(garageId)) {
            throw new SubscriptionReadOnlyException(
                    "SUBSCRIPTION_READ_ONLY",
                    "Xưởng đang ở chế độ chỉ xem. Gia hạn gói để mở lại."
            );
        }

        return true;
    }

    private boolean isExcludedPath(String path) {
        return EXCLUDED_PREFIXES.stream().anyMatch(path::startsWith);
    }
}
