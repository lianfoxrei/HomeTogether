package com.hometogether.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class SecurityDtos {

    private SecurityDtos() {}

    public record LogoutAllRequest(Boolean keepCurrentSession) {}

    public record ChangePasswordRequest(
        String currentPassword,
        @NotBlank @Size(min = 8, max = 128) String newPassword,
        Boolean revokeOtherSessions
    ) {}

    public record LinkGoogleRequest(@NotBlank String idToken) {}

    public record SessionItem(
        Long id,
        String deviceType,
        String deviceName,
        String operatingSystem,
        String browser,
        String ipAddress,
        String locationCountry,
        String locationRegion,
        String locationCity,
        String locationSource,
        Instant lastSeenAt,
        Instant createdAt,
        Instant expiresAt,
        boolean isCurrent
    ) {}

    public record LoginHistoryItem(
        Long id,
        Long sessionId,
        String loginMethod,
        String outcome,
        String failureReason,
        String deviceType,
        String deviceName,
        String operatingSystem,
        String browser,
        String ipAddress,
        String locationCountry,
        String locationRegion,
        String locationCity,
        String locationSource,
        boolean suspicious,
        String suspiciousReason,
        Instant occurredAt
    ) {}

    public record PageResponse<T>(
        java.util.List<T> items,
        int page,
        int size,
        long totalElements,
        int totalPages
    ) {}
}
