package com.hometogether.user.controller;

import com.hometogether.auth.security.CurrentUser;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.user.dto.UserDtos.*;
import com.hometogether.user.service.UserProfileService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class UserProfileController {

    private final UserProfileService userProfileService;
    private final MediaStorageService mediaStorageService;

    public UserProfileController(UserProfileService userProfileService, MediaStorageService mediaStorageService) {
        this.userProfileService = userProfileService;
        this.mediaStorageService = mediaStorageService;
    }

    @GetMapping("/api/users/me")
    public UserProfileResponse getProfile(@AuthenticationPrincipal CurrentUser currentUser) {
        return userProfileService.getProfile(currentUser);
    }

    @PatchMapping("/api/users/me")
    public UserProfileResponse updateProfile(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody UpdateProfileRequest request
    ) {
        return userProfileService.updateProfile(currentUser, request);
    }

    @PostMapping(value = "/api/users/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserProfileResponse uploadAvatar(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestPart("file") MultipartFile file
    ) {
        MediaStorageService.MediaItem media = mediaStorageService.uploadAvatarImage(currentUser.userId(), currentUser.userId(), file);
        return userProfileService.updateProfile(
            currentUser,
            new UpdateProfileRequest(null, null, null, null, null, null, null, null, null, null, null, media.signedUrl())
        );
    }

    @GetMapping("/api/users/lookup")
    public UserLookupResponse lookupByUsername(@RequestParam String username) {
        return userProfileService.lookupByExactUsername(username);
    }

    @GetMapping("/api/dashboard/summary")
    public DashboardSummaryResponse getDashboardSummary(@AuthenticationPrincipal CurrentUser currentUser) {
        return userProfileService.getDashboardSummary(currentUser);
    }
}
