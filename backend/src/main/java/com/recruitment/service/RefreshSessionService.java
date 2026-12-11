package com.recruitment.service;

import com.recruitment.entity.RefreshSession;
import com.recruitment.entity.User;
import com.recruitment.repository.RefreshSessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshSessionService {
    public static final String COOKIE_NAME = "smarthire_refresh";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshSessionRepository sessions;
    private final long expirationMs;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public RefreshSessionService(
            RefreshSessionRepository sessions,
            @Value("${app.auth.refresh-token.expiration-ms:2592000000}") long expirationMs,
            @Value("${app.auth.refresh-cookie.secure:false}") boolean cookieSecure,
            @Value("${app.auth.refresh-cookie.same-site:Lax}") String cookieSameSite) {
        this.sessions = sessions;
        this.expirationMs = expirationMs;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
        if (expirationMs <= 0) {
            throw new IllegalArgumentException("Refresh token lifetime must be positive");
        }
        if ("None".equalsIgnoreCase(cookieSameSite) && !cookieSecure) {
            throw new IllegalArgumentException("SameSite=None refresh cookies require Secure=true");
        }
    }

    @Transactional
    public IssuedSession issue(User user) {
        Instant now = Instant.now();
        sessions.deleteByExpiresAtBefore(now);

        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant expiresAt = now.plusMillis(expirationMs);

        RefreshSession session = new RefreshSession();
        session.setUser(user);
        session.setTokenHash(hash(rawToken));
        session.setTokenVersion(user.getTokenVersion());
        session.setExpiresAt(expiresAt);
        sessions.save(session);
        return new IssuedSession(user, rawToken, expiresAt);
    }

    @Transactional
    public IssuedSession rotate(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw unauthorized();
        }
        RefreshSession current = sessions.findByTokenHash(hash(rawToken)).orElseThrow(this::unauthorized);
        User user = current.getUser();
        if (!current.getExpiresAt().isAfter(Instant.now())
                || !user.isEnabled()
                || current.getTokenVersion() != user.getTokenVersion()) {
            throw unauthorized();
        }
        sessions.delete(current);
        return issue(user);
    }

    @Transactional
    public void revoke(String rawToken) {
        if (rawToken != null && !rawToken.isBlank()) {
            sessions.deleteByTokenHash(hash(rawToken));
        }
    }

    public ResponseCookie cookie(IssuedSession session) {
        return buildCookie(session.refreshToken(),
                Duration.between(Instant.now(), session.expiresAt()), isCrossSiteCookie());
    }

    public ResponseCookie expiredCookie() {
        return buildCookie("", Duration.ZERO, isCrossSiteCookie());
    }

    public ResponseCookie expiredLegacyCookie() {
        return buildCookie("", Duration.ZERO, false);
    }

    private boolean isCrossSiteCookie() {
        return cookieSecure && "None".equalsIgnoreCase(cookieSameSite);
    }

    private ResponseCookie buildCookie(String value, Duration maxAge, boolean partitioned) {
        return ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .partitioned(partitioned)
                .sameSite(cookieSameSite)
                .path("/api/auth")
                .maxAge(maxAge)
                .build();
    }

    private String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh session is invalid or expired. Sign in again.");
    }

    public record IssuedSession(User user, String refreshToken, Instant expiresAt) {}
}
