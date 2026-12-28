package com.hometogether.family.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.dto.FamilyDtos.*;
import com.hometogether.family.service.FamilyService;
import com.hometogether.memory.service.MediaStorageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
public class FamilyController {

    private final FamilyService familyService;
    private final MediaStorageService mediaStorageService;

    public FamilyController(FamilyService familyService, MediaStorageService mediaStorageService) {
        this.familyService = familyService;
        this.mediaStorageService = mediaStorageService;
    }

    @PostMapping("/api/families")
    @ResponseStatus(HttpStatus.CREATED)
    public FamilySummary createFamily(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody CreateFamilyRequest request
    ) {
        return familyService.createFamily(currentUser, request);
    }

    @GetMapping("/api/families")
    public List<FamilySummary> listMyFamilies(@AuthenticationPrincipal CurrentUser currentUser) {
        return familyService.listMyFamilies(currentUser);
    }

    @GetMapping("/api/families/{familyId}")
    public FamilyDetail getFamilyDetail(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return familyService.getFamilyDetail(currentUser, familyId);
    }

    @PatchMapping("/api/families/{familyId}")
    public FamilyDetail updateFamily(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody UpdateFamilyRequest request
    ) {
        return familyService.updateFamily(currentUser, familyId, request);
    }

    @PostMapping(value = "/api/families/{familyId}/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FamilyDetail uploadFamilyAvatar(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @RequestPart("file") MultipartFile file
    ) {
        FamilyDetail detail = familyService.getFamilyDetail(currentUser, familyId);
        if (!"OWNER".equals(detail.myRole()) && !detail.myIsAdmin()) {
            throw new org.springframework.web.server.ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Only OWNER or ADMIN can update family details."
            );
        }
        MediaStorageService.MediaItem media = mediaStorageService.uploadAvatarImage(currentUser.userId(), familyId, file);
        return familyService.updateFamily(currentUser, familyId, new UpdateFamilyRequest(null, null, media.signedUrl()));
    }

    @PostMapping("/api/families/{familyId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationCreatedResponse inviteMember(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody InviteMemberRequest request
    ) {
        return familyService.createInvitation(currentUser, familyId, request);
    }

    @GetMapping("/api/families/{familyId}/invitations")
    public List<InvitationItem> listInvitations(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return familyService.listFamilyInvitations(currentUser, familyId);
    }

    @DeleteMapping("/api/families/{familyId}/invitations/{invitationId}")
    public MessageResponse revokeInvitation(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long invitationId
    ) {
        return familyService.revokeInvitation(currentUser, familyId, invitationId);
    }

    @GetMapping("/api/family-invitations/pending")
    public List<InvitationItem> listMyPendingInvitations(@AuthenticationPrincipal CurrentUser currentUser) {
        return familyService.listMyPendingInvitations(currentUser);
    }

    @PostMapping("/api/family-invitations/{token}/accept")
    public MessageResponse acceptInvitation(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable String token
    ) {
        return familyService.acceptInvitation(currentUser, token);
    }

    @PostMapping("/api/family-invitations/{token}/reject")
    public MessageResponse rejectInvitation(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable String token
    ) {
        return familyService.rejectInvitation(currentUser, token);
    }

    @PostMapping("/api/family-invitations/{invitationId}/accept-by-id")
    public MessageResponse acceptInvitationById(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long invitationId
    ) {
        return familyService.acceptInvitationById(currentUser, invitationId);
    }

    @PostMapping("/api/family-invitations/{invitationId}/reject-by-id")
    public MessageResponse rejectInvitationById(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long invitationId
    ) {
        return familyService.rejectInvitationById(currentUser, invitationId);
    }

    @PostMapping("/api/families/{familyId}/invite-links")
    @ResponseStatus(HttpStatus.CREATED)
    public InviteLinkCreatedResponse createInviteLink(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody(required = false) CreateInviteLinkRequest request
    ) {
        return familyService.createInviteLink(currentUser, familyId, request);
    }

    @GetMapping("/api/families/{familyId}/invite-links")
    public List<InviteLinkItem> listInviteLinks(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return familyService.listInviteLinks(currentUser, familyId);
    }

    @DeleteMapping("/api/families/{familyId}/invite-links/{linkId}")
    public MessageResponse revokeInviteLink(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long linkId
    ) {
        return familyService.revokeInviteLink(currentUser, familyId, linkId);
    }

    @PostMapping("/api/family-invite-links/{token}/request-join")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse requestJoinViaLink(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable String token
    ) {
        return familyService.requestJoinViaLink(currentUser, token);
    }

    @GetMapping("/api/families/{familyId}/join-requests")
    public List<JoinRequestItem> listJoinRequests(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return familyService.listJoinRequests(currentUser, familyId);
    }

    @PostMapping("/api/families/{familyId}/join-requests/{requestId}/approve")
    public MessageResponse approveJoinRequest(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long requestId,
        @Valid @RequestBody(required = false) ReviewJoinRequest request
    ) {
        return familyService.approveJoinRequest(currentUser, familyId, requestId, request);
    }

    @PostMapping("/api/families/{familyId}/join-requests/{requestId}/reject")
    public MessageResponse rejectJoinRequest(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long requestId,
        @Valid @RequestBody(required = false) ReviewJoinRequest request
    ) {
        return familyService.rejectJoinRequest(currentUser, familyId, requestId, request);
    }

    @PatchMapping("/api/families/{familyId}/members/{userId}/role")
    public MessageResponse updateMemberRole(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long userId,
        @Valid @RequestBody UpdateRoleRequest request
    ) {
        return familyService.updateMemberRole(currentUser, familyId, userId, request);
    }

    @PatchMapping("/api/families/{familyId}/members/{userId}/family-title")
    public MessageResponse updateMemberFamilyTitle(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long userId,
        @Valid @RequestBody UpdateFamilyTitleRequest request
    ) {
        return familyService.updateMemberFamilyTitle(currentUser, familyId, userId, request);
    }

    @PostMapping("/api/families/{familyId}/transfer-admin")
    public MessageResponse transferAdmin(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody TransferRoleRequest request
    ) {
        return familyService.transferAdmin(currentUser, familyId, request);
    }

    @PostMapping("/api/families/{familyId}/transfer-ownership")
    public MessageResponse transferOwnership(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody TransferRoleRequest request
    ) {
        return familyService.transferOwnership(currentUser, familyId, request);
    }

    @DeleteMapping("/api/families/{familyId}/members/{userId}")
    public MessageResponse removeMember(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long userId
    ) {
        return familyService.removeMember(currentUser, familyId, userId);
    }

    @PostMapping("/api/families/{familyId}/leave")
    public MessageResponse leaveFamily(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return familyService.leaveFamily(currentUser, familyId);
    }

    @PostMapping("/api/families/{familyId}/disband")
    public MessageResponse disbandFamily(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return familyService.disbandFamily(currentUser, familyId);
    }
}
