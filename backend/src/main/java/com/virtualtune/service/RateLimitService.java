package com.virtualtune.service;

import com.virtualtune.exception.ApiBusinessException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe sliding-window & cooldown rate limiter for authentication endpoints (NFR-03).
 */
@Service
public class RateLimitService {

    private final Map<String, Deque<Long>> slidingWindows = new ConcurrentHashMap<>();
    private final Map<String, Long> cooldownUntilEpochMs = new ConcurrentHashMap<>();

    public void checkSlidingWindow(String bucketKey, int maxRequests, long windowSeconds, String message) {
        long now = System.currentTimeMillis();
        long cutoff = now - (windowSeconds * 1000L);
        Deque<Long> deque = slidingWindows.computeIfAbsent(bucketKey, _ -> new ArrayDeque<>());

        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() < cutoff) {
                deque.pollFirst();
            }
            if (deque.size() >= maxRequests) {
                long oldest = deque.peekFirst() != null ? deque.peekFirst() : now;
                long retrySec = Math.max(1L, ((oldest + windowSeconds * 1000L) - now + 999L) / 1000L);
                throw ApiBusinessException.rateLimited("RATE_LIMITED", message, retrySec);
            }
            deque.addLast(now);
        }
    }

    public void checkCooldown(String cooldownKey, long cooldownSeconds, String message) {
        long now = System.currentTimeMillis();
        Long until = cooldownUntilEpochMs.get(cooldownKey);
        if (until != null && until > now) {
            long retrySec = Math.max(1L, (until - now + 999L) / 1000L);
            throw ApiBusinessException.rateLimited("RATE_LIMITED", message, retrySec);
        }
        cooldownUntilEpochMs.put(cooldownKey, now + (cooldownSeconds * 1000L));
    }

    public long getRemainingCooldownSeconds(String cooldownKey) {
        Long until = cooldownUntilEpochMs.get(cooldownKey);
        if (until == null) return 0L;
        long now = System.currentTimeMillis();
        return until > now ? Math.max(1L, (until - now + 999L) / 1000L) : 0L;
    }

    public void clearAllForTests() {
        slidingWindows.clear();
        cooldownUntilEpochMs.clear();
    }

    public static String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        String addr = request.getRemoteAddr();
        return (addr != null && !addr.isBlank()) ? addr.trim() : "unknown";
    }

    public static String normalizeKey(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
