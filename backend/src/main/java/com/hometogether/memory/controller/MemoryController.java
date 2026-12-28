package com.hometogether.memory.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.memory.dto.MemoryDtos.*;
import com.hometogether.memory.service.MemoryService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
public class MemoryController {

    private final MemoryService memoryService;

    public MemoryController(MemoryService memoryService) {
        this.memoryService = memoryService;
    }

    // ==================== STORIES ====================

    @GetMapping("/api/memories")
    public List<MemoryItem> listMemories(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestParam(required = false) String visibility,
        @RequestParam(required = false) Long familyId,
        @RequestParam(defaultValue = "false") boolean mineOnly
    ) {
        return memoryService.listMemories(currentUser, visibility, familyId, mineOnly);
    }

    @GetMapping("/api/memories/{memoryId}")
    public MemoryItem getMemory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long memoryId
    ) {
        return memoryService.getMemory(currentUser, memoryId);
    }

    @PostMapping("/api/memories")
    @ResponseStatus(HttpStatus.CREATED)
    public MemoryItem createMemory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody CreateMemoryRequest request
    ) {
        return memoryService.createMemory(currentUser, request);
    }

    @PatchMapping("/api/memories/{memoryId}")
    public MemoryItem updateMemory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long memoryId,
        @Valid @RequestBody UpdateMemoryRequest request
    ) {
        return memoryService.updateMemory(currentUser, memoryId, request);
    }

    @DeleteMapping("/api/memories/{memoryId}")
    public MessageResponse deleteMemory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long memoryId
    ) {
        return memoryService.deleteMemory(currentUser, memoryId);
    }

    // ==================== ALBUMS ====================

    @GetMapping("/api/albums")
    public List<AlbumItem> listAlbums(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestParam(required = false) Long familyId
    ) {
        return memoryService.listAlbums(currentUser, familyId);
    }

    @GetMapping("/api/albums/{albumId}")
    public AlbumItem getAlbum(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId
    ) {
        return memoryService.getAlbum(currentUser, albumId);
    }

    @PostMapping("/api/albums")
    @ResponseStatus(HttpStatus.CREATED)
    public AlbumItem createAlbum(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody CreateAlbumRequest request
    ) {
        return memoryService.createAlbum(currentUser, request);
    }

    @PatchMapping("/api/albums/{albumId}")
    public AlbumItem updateAlbum(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId,
        @Valid @RequestBody UpdateAlbumRequest request
    ) {
        return memoryService.updateAlbum(currentUser, albumId, request);
    }

    @PostMapping(value = "/api/albums/{albumId}/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AlbumItem uploadAlbumCover(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId,
        @RequestParam("file") MultipartFile file
    ) {
        return memoryService.uploadAlbumCover(currentUser, albumId, file);
    }

    @DeleteMapping("/api/albums/{albumId}")
    public MessageResponse deleteAlbum(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId
    ) {
        return memoryService.deleteAlbum(currentUser, albumId);
    }

    // ==================== ALBUM MEDIA ====================

    @GetMapping("/api/albums/{albumId}/media")
    public List<AlbumMediaItem> listAlbumMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId
    ) {
        return memoryService.listAlbumMedia(currentUser, albumId);
    }

    @GetMapping("/api/families/{familyId}/memories/media")
    public List<AlbumMediaItem> listFamilyMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return memoryService.listFamilyMedia(currentUser, familyId);
    }

    @PostMapping(value = "/api/albums/{albumId}/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AlbumMediaItem uploadAlbumMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId,
        @RequestParam("file") MultipartFile file,
        @RequestParam(required = false) String title,
        @RequestParam(required = false) String caption,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate takenDate,
        @RequestParam(required = false) String locationName,
        @RequestParam(required = false) Long eventId,
        @RequestParam(required = false) List<Long> taggedUserIds
    ) {
        return memoryService.uploadAlbumMedia(
            currentUser, albumId, file, title, caption, takenDate, locationName, eventId, taggedUserIds
        );
    }

    @PatchMapping("/api/albums/{albumId}/media/{albumMediaId}")
    public AlbumMediaItem updateAlbumMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId,
        @PathVariable Long albumMediaId,
        @Valid @RequestBody UpdateAlbumMediaRequest request
    ) {
        return memoryService.updateAlbumMedia(currentUser, albumId, albumMediaId, request);
    }

    @DeleteMapping("/api/albums/{albumId}/media/{albumMediaId}")
    public MessageResponse deleteAlbumMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long albumId,
        @PathVariable Long albumMediaId
    ) {
        return memoryService.deleteAlbumMedia(currentUser, albumId, albumMediaId);
    }
}
