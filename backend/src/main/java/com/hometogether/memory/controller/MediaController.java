package com.hometogether.memory.controller;

import com.hometogether.auth.security.CurrentUser;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.memory.service.MediaStorageService.MediaItem;
import com.hometogether.memory.service.MediaStorageService.ResolvedDownload;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
public class MediaController {

    private final MediaStorageService mediaStorageService;

    public MediaController(MediaStorageService mediaStorageService) {
        this.mediaStorageService = mediaStorageService;
    }

    @PostMapping(value = "/api/memories/{memoryId}/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MediaItem uploadMemoryMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long memoryId,
        @RequestParam("file") MultipartFile file
    ) {
        return mediaStorageService.uploadMemoryMedia(currentUser, memoryId, file);
    }

    @GetMapping("/api/memories/{memoryId}/media")
    public List<MediaItem> listMemoryMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long memoryId
    ) {
        return mediaStorageService.listMemoryMedia(currentUser, memoryId);
    }

    @DeleteMapping("/api/memories/{memoryId}/media/{mediaId}")
    public Map<String, String> deleteMemoryMedia(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long memoryId,
        @PathVariable Long mediaId
    ) {
        return mediaStorageService.deleteMemoryMedia(currentUser, memoryId, mediaId);
    }

    @GetMapping("/api/media/download/{mediaId}")
    public ResponseEntity<Resource> downloadSigned(
        @PathVariable Long mediaId,
        @RequestParam("exp") long exp,
        @RequestParam("sig") String sig
    ) {
        ResolvedDownload dl = mediaStorageService.resolveSignedDownload(mediaId, exp, sig);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(dl.mimeType()))
            .cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePrivate())
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + dl.originalName() + "\"")
            .body(dl.resource());
    }
}
