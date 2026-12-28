package com.hometogether.auth.service;

import com.hometogether.auth.entity.User;
import com.hometogether.auth.security.CurrentUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class JwtTokenService {

    private final SecretKey signingKey;
    private final long accessTokenTtlSeconds;
    private final long refreshTokenTtlSeconds;
    private final long rememberMeRefreshTokenTtlSeconds;
    private final SecureRandom secureRandom = new SecureRandom();

    public JwtTokenService(
        @Value("${app.security.jwt.secret:hometogether-dev-jwt-secret-key-at-least-32-bytes-long}") String secret,
        @Value("${app.security.jwt.access-token-ttl-seconds:86400}") long accessTokenTtlSeconds,
        @Value("${app.security.jwt.refresh-token-ttl-seconds:259200}") long refreshTokenTtlSeconds,
        @Value("${app.security.jwt.remember-me-refresh-token-ttl-seconds:604800}") long rememberMeRefreshTokenTtlSeconds
    ) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            keyBytes = sha256Bytes(secret);
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.accessTokenTtlSeconds = accessTokenTtlSeconds;
        this.refreshTokenTtlSeconds = refreshTokenTtlSeconds;
        this.rememberMeRefreshTokenTtlSeconds = rememberMeRefreshTokenTtlSeconds;
    }

    public String createAccessToken(User user, Long sessionId) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(accessTokenTtlSeconds);
        return Jwts.builder()
            .subject(String.valueOf(user.getId()))
            .claim("email", user.getEmail())
            .claim("sid", sessionId)
            .issuedAt(Date.from(now))
            .expiration(Date.from(exp))
            .signWith(signingKey)
            .compact();
    }

    public Optional<CurrentUser> parseAccessToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        try {
            Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
            Long userId = Long.parseLong(claims.getSubject());
            String email = claims.get("email", String.class);
            Number sidNum = claims.get("sid", Number.class);
            if (sidNum == null) {
                return Optional.empty();
            }
            return Optional.of(new CurrentUser(userId, email, sidNum.longValue()));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    public String generateOpaqueToken() {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String generateSixDigitOtp() {
        int code = 100_000 + secureRandom.nextInt(900_000);
        return String.valueOf(code);
    }

    public String sha256Hex(String rawToken) {
        return HexFormat.of().formatHex(sha256Bytes(rawToken));
    }

    private byte[] sha256Bytes(String value) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public long getAccessTokenTtlSeconds() {
        return accessTokenTtlSeconds;
    }

    public long getRefreshTokenTtlSeconds(boolean rememberMe) {
        return rememberMe ? rememberMeRefreshTokenTtlSeconds : refreshTokenTtlSeconds;
    }

    public long getDefaultRefreshTokenTtlSeconds() {
        return refreshTokenTtlSeconds;
    }

    public long getRememberMeRefreshTokenTtlSeconds() {
        return rememberMeRefreshTokenTtlSeconds;
    }
}
