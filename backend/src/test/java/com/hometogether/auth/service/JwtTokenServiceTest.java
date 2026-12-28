package com.hometogether.auth.service;

import com.hometogether.auth.entity.User;
import com.hometogether.auth.security.CurrentUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class JwtTokenServiceTest {

    private static final String SECRET = "test-secret-key-for-hometogether-jwt-at-least-32-bytes";
    private JwtTokenService jwtTokenService;
    private User user;

    @BeforeEach
    void setUp() {
        jwtTokenService = new JwtTokenService(SECRET, 3600, 259200, 604800);
        user = new User();
        ReflectionTestUtils.setField(user, "id", 42L);
        user.setEmail("alice@example.com");
    }

    @Test
    void parseAccessToken_returnsCurrentUserForValidToken() {
        String token = jwtTokenService.createAccessToken(user, 99L);

        Optional<CurrentUser> parsed = jwtTokenService.parseAccessToken(token);

        assertThat(parsed).isPresent();
        assertThat(parsed.get().userId()).isEqualTo(42L);
        assertThat(parsed.get().email()).isEqualTo("alice@example.com");
        assertThat(parsed.get().sessionId()).isEqualTo(99L);
    }

    @Test
    void parseAccessToken_returnsEmptyForTamperedToken() {
        String token = jwtTokenService.createAccessToken(user, 99L) + "tampered";

        assertThat(jwtTokenService.parseAccessToken(token)).isEmpty();
    }

    @Test
    void parseAccessToken_returnsEmptyForExpiredToken() {
        JwtTokenService expiredService = new JwtTokenService(SECRET, -10, 259200, 604800);
        String token = expiredService.createAccessToken(user, 99L);

        assertThat(jwtTokenService.parseAccessToken(token)).isEmpty();
    }
}
