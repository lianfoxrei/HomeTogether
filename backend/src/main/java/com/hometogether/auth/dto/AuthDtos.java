package com.hometogether.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
        @NotBlank @Size(min = 2, max = 150) String fullName,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8, max = 128) String password
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password,
        boolean rememberMe
    ) {}

    public record GoogleLoginRequest(
        @NotBlank String idToken,
        boolean rememberMe
    ) {}

    public record RefreshRequest(
        @NotBlank String refreshToken
    ) {}

    public record VerifyEmailRequest(
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6, max = 6) String otp
    ) {}

    public record ResendVerificationRequest(
        @NotBlank @Email String email
    ) {}

    public record ForgotPasswordRequest(
        @NotBlank @Email String email
    ) {}

    public record VerifyResetOtpRequest(
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6, max = 6) String otp
    ) {}

    public record ResetPasswordRequest(
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6, max = 6) String otp,
        @NotBlank @Size(min = 8, max = 128) String newPassword
    ) {}

    public record UserSummary(
        Long id,
        String email,
        String fullName,
        String avatarUrl
    ) {}

    public record AuthResponse(
        String accessToken,
        String refreshToken,
        long accessTokenExpiresInSeconds,
        long refreshTokenExpiresInSeconds,
        Instant sessionExpiresAt,
        Long sessionId,
        UserSummary user,
        String message
    ) {}

    public record MessageResponse(String message) {}

    public record AuthConfigResponse(
        String googleClientId,
        boolean googleEnabled,
        long accessTokenTtlSeconds,
        long refreshTokenTtlSeconds,
        long rememberMeRefreshTokenTtlSeconds
    ) {}
}
