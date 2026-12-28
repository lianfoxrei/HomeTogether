package com.hometogether.genealogy.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class GenealogyDtos {

    private GenealogyDtos() {}

    public record CreateGenealogyRequest(
        @NotNull Long familyId,
        @NotBlank @Size(min = 2, max = 200) String name,
        @Size(max = 2000) String description,
        @Size(max = 100) String relationshipLabel
    ) {}

    public record RequestLinkRequest(
        @NotNull Long familyId,
        @NotBlank @Size(max = 100) String relationshipLabel
    ) {}

    public record CreatePersonRequest(
        @NotBlank @Size(min = 1, max = 200) String fullName,
        @Size(max = 200) String alternateName,
        String gender,
        Integer birthOrder,
        LocalDate birthDate,
        @Size(max = 50) String lunarBirthDate,
        LocalDate deathDate,
        @Size(max = 50) String lunarDeathDate,
        @Size(max = 255) String birthPlace,
        @Size(max = 255) String deathPlace,
        @Size(max = 255) String burialPlace,
        @Size(max = 200) String occupation,
        @Size(max = 30) String phone,
        @Size(max = 255) String address,
        String biography,
        Boolean living
    ) {}

    public record GenealogyLookupResponse(
        Long id,
        String name,
        String description,
        long linkedFamilyCount
    ) {}

    public record CreateParentChildRequest(
        @NotNull Long parentPersonId,
        @NotNull Long childPersonId,
        String parentType
    ) {}

    public record CreateSpouseRequest(
        @NotNull Long personAId,
        @NotNull Long personBId
    ) {}

    public record OpenVoteRequest(
        @NotBlank String voteType,
        Long targetBranchId,
        @NotNull Integer durationDays
    ) {}

    public record CastBallotRequest(
        @NotBlank String choice,
        @Size(max = 1000) String reason
    ) {}

    public record GenealogySummary(
        Long id,
        String name,
        String description,
        Long ownerUserId,
        Long createdBy,
        String myRole,
        long linkedFamilyCount,
        Instant createdAt
    ) {}

    public record LinkedFamilyItem(
        Long linkId,
        Long familyId,
        String familyName,
        Long representativeUserId,
        String representativeName,
        String relationshipLabel,
        Instant linkedAt
    ) {}

    public record PersonItem(
        Long id,
        String fullName,
        String alternateName,
        String gender,
        Integer birthOrder,
        LocalDate birthDate,
        String lunarBirthDate,
        LocalDate deathDate,
        String lunarDeathDate,
        String birthPlace,
        String deathPlace,
        String burialPlace,
        String occupation,
        String phone,
        String address,
        String biography,
        String avatarUrl,
        boolean living
    ) {}

    public record RelationshipItem(
        Long id,
        Long personId,
        Long relatedPersonId,
        String relationshipType,
        String parentType
    ) {}

    public record TreeResponse(
        GenealogySummary genealogy,
        List<LinkedFamilyItem> linkedFamilies,
        List<PersonItem> persons,
        List<RelationshipItem> relationships
    ) {}

    public record VoteItem(
        Long id,
        String voteType,
        Long targetBranchId,
        String targetPersonName,
        String status,
        boolean closedEarly,
        String closeReason,
        boolean autoFinalized,
        int totalFamiliesSnapshot,
        int requiredParticipation,
        int yesCount,
        int noCount,
        boolean canVote,
        boolean hasVoted,
        Instant startsAt,
        Instant endsAt,
        Instant resultAt
    ) {}

    public record TrashItemDto(
        Long id,
        String entityType,
        Long entityId,
        String deleteReason,
        Instant deletedAt,
        Instant expiresAt
    ) {}
}
