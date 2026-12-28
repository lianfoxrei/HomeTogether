package com.hometogether.family.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class FamilyDtos {

    private FamilyDtos() {}

    public record CreateFamilyRequest(
        @NotBlank @Size(min = 2, max = 150) String name,
        @Size(max = 1000) String description,
        @Size(max = 500) String avatarUrl
    ) {}

    public record UpdateFamilyRequest(
        @Size(min = 2, max = 150) String name,
        @Size(max = 1000) String description,
        @Size(max = 500) String avatarUrl
    ) {}

    public record InviteMemberRequest(
        @Email @Size(max = 255) String email,
        @Size(min = 3, max = 31) String username
    ) {}

    public record CreateInviteLinkRequest(
        @Min(1) @Max(720) Integer expiresInHours,
        @Min(1) @Max(500) Integer maxUses
    ) {}

    public record ReviewJoinRequest(
        @Size(max = 500) String note
    ) {}

    public record UpdateRoleRequest(
        @NotBlank String role,
        @Size(max = 500) String reason
    ) {}

    public record UpdateFamilyTitleRequest(
        @Size(max = 60) String familyTitle
    ) {}

    public record TransferRoleRequest(
        @NotNull Long targetUserId,
        @Size(max = 500) String reason
    ) {}

    public record FamilySummary(
        Long id,
        String name,
        String description,
        String avatarUrl,
        String status,
        String myRole,
        boolean myIsAdmin,
        long memberCount,
        Instant createdAt
    ) {}

    public record FamilyMemberItem(
        Long userId,
        String fullName,
        String email,
        String username,
        String phone,
        String avatarUrl,
        String role,
        boolean isAdmin,
        String familyTitle,
        boolean isDefaultRepresentative,
        Instant joinedAt
    ) {}

    public record FamilyDetail(
        Long id,
        String name,
        String description,
        String avatarUrl,
        String status,
        Long defaultRepresentativeUserId,
        String myRole,
        boolean myIsAdmin,
        List<FamilyMemberItem> members,
        Instant createdAt
    ) {}

    public record InvitationItem(
        Long id,
        Long familyId,
        String familyName,
        String inviteMethod,
        String invitedEmail,
        Long invitedUserId,
        String invitedUsername,
        String status,
        Instant expiresAt,
        Instant createdAt
    ) {}

    public record InvitationCreatedResponse(
        Long id,
        String inviteMethod,
        String invitedEmail,
        String invitedUsername,
        String inviteToken,
        Instant expiresAt,
        String message
    ) {}

    public record InviteLinkCreatedResponse(
        Long id,
        String token,
        Integer maxUses,
        int usedCount,
        Instant expiresAt
    ) {}

    public record InviteLinkItem(
        Long id,
        String code,
        Integer maxUses,
        int usedCount,
        Instant expiresAt,
        Instant createdAt
    ) {}

    public record JoinRequestItem(
        Long id,
        Long userId,
        String fullName,
        String username,
        String avatarUrl,
        String status,
        Instant createdAt
    ) {}
}
