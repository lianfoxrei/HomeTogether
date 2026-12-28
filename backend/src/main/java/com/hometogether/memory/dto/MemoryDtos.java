package com.hometogether.memory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class MemoryDtos {

    private MemoryDtos() {}

    public record CreateMemoryRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        String content,
        LocalDate memoryDate,
        @NotBlank String visibility,
        Long familyId,
        Long genealogyId,
        Long albumId,
        Long eventId,
        @Size(max = 200) String locationName,
        List<Long> taggedUserIds,
        List<Long> customViewerUserIds
    ) {}

    public record UpdateMemoryRequest(
        @Size(min = 1, max = 200) String title,
        String content,
        LocalDate memoryDate,
        String visibility,
        Long albumId,
        Long eventId,
        @Size(max = 200) String locationName,
        List<Long> taggedUserIds,
        List<Long> customViewerUserIds
    ) {}

    public record MemoryItem(
        Long id,
        Long createdBy,
        String createdByName,
        Long familyId,
        Long genealogyId,
        Long albumId,
        Long eventId,
        String title,
        String content,
        LocalDate memoryDate,
        String locationName,
        List<Long> taggedUserIds,
        String visibility,
        List<Long> customViewerUserIds,
        boolean canEdit,
        boolean canDelete,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record CreateAlbumRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        @Size(max = 1000) String description,
        @NotBlank String visibility,
        Long familyId,
        Long genealogyId
    ) {}

    public record UpdateAlbumRequest(
        @Size(min = 1, max = 200) String title,
        @Size(max = 1000) String description,
        String visibility,
        Long coverMediaId
    ) {}

    public record AlbumItem(
        Long id,
        Long createdBy,
        String createdByName,
        Long familyId,
        Long genealogyId,
        String title,
        String description,
        Long coverMediaId,
        String coverUrl,
        String visibility,
        int photoCount,
        int videoCount,
        boolean canEdit,
        boolean canDelete,
        Instant createdAt
    ) {}

    public record AlbumMediaItem(
        Long id,
        Long albumId,
        String albumTitle,
        String albumVisibility,
        Long familyId,
        Long mediaFileId,
        Long uploadedBy,
        String uploadedByName,
        String originalName,
        String mimeType,
        Long fileSize,
        String mediaType,
        String signedUrl,
        Instant expiresAt,
        String title,
        String caption,
        LocalDate takenDate,
        String locationName,
        Long eventId,
        List<Long> taggedUserIds,
        boolean canEdit,
        boolean canDelete,
        Instant createdAt
    ) {}

    public record UpdateAlbumMediaRequest(
        @Size(max = 200) String title,
        @Size(max = 2000) String caption,
        LocalDate takenDate,
        @Size(max = 200) String locationName,
        Long eventId,
        List<Long> taggedUserIds
    ) {}
}
