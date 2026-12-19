package com.virtualtune.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

public final class TokenCodecUtil {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private TokenCodecUtil() {
        // Utility class
    }

    public static String generateRawUrlToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm is unavailable", ex);
        }
    }

    public static String resolveSafeFrontendOrigin(String candidateOrigin, String defaultBaseUrl, boolean allowLocalOrigin) {
        String cleanDefault = trimTrailingSlashes(defaultBaseUrl != null ? defaultBaseUrl : "http://localhost:5173");
        if (allowLocalOrigin && candidateOrigin != null) {
            String trimmed = trimTrailingSlashes(candidateOrigin.trim());
            if (trimmed.startsWith("http://localhost:") || trimmed.startsWith("http://127.0.0.1:")) {
                return trimmed;
            }
        }
        return cleanDefault;
    }

    public static String trimTrailingSlashes(String url) {
        if (url == null) return "";
        int end = url.length();
        while (end > 0 && url.charAt(end - 1) == '/') {
            end--;
        }
        return url.substring(0, end);
    }
}
