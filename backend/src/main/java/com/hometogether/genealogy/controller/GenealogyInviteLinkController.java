package com.hometogether.genealogy.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.genealogy.service.GenealogyInviteLinkService;
import com.hometogether.genealogy.service.GenealogyInviteLinkService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class GenealogyInviteLinkController {

    private final GenealogyInviteLinkService inviteLinkService;

    public GenealogyInviteLinkController(GenealogyInviteLinkService inviteLinkService) {
        this.inviteLinkService = inviteLinkService;
    }

    @PostMapping("/api/genealogies/{genealogyId}/invite-links")
    @ResponseStatus(HttpStatus.CREATED)
    public GenealogyInviteLinkItem createInviteCode(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @RequestBody(required = false) CreateInviteCodeRequest request
    ) {
        return inviteLinkService.createInviteCode(user, genealogyId, request);
    }

    @GetMapping("/api/genealogies/{genealogyId}/invite-links")
    public List<GenealogyInviteLinkItem> listInviteCodes(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId
    ) {
        return inviteLinkService.listInviteCodes(user, genealogyId);
    }

    @DeleteMapping("/api/genealogies/{genealogyId}/invite-links/{linkId}")
    public MessageResponse revokeInviteCode(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @PathVariable Long linkId
    ) {
        return inviteLinkService.revokeInviteCode(user, genealogyId, linkId);
    }

    @GetMapping("/api/genealogy-invite-links/{code}/preview")
    public InviteCodePreview previewByCode(@PathVariable String code) {
        return inviteLinkService.previewByCode(code);
    }

    @PostMapping("/api/genealogy-invite-links/{code}/request-link")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse requestLinkByCode(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable String code,
        @Valid @RequestBody JoinByCodeRequest request
    ) {
        return inviteLinkService.requestLinkByCode(user, code, request);
    }

    @PostMapping("/api/genealogies/{genealogyId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse inviteFamily(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long genealogyId,
        @Valid @RequestBody InviteFamilyRequest request
    ) {
        return inviteLinkService.inviteFamily(user, genealogyId, request);
    }

    @GetMapping("/api/genealogies/invitations/mine")
    public List<GenealogyInvitationItem> listMyInvitations(@AuthenticationPrincipal CurrentUser user) {
        return inviteLinkService.listMyPendingInvitations(user);
    }

    @PostMapping("/api/genealogies/invitations/{invitationId}/accept")
    public MessageResponse acceptInvitation(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long invitationId
    ) {
        return inviteLinkService.acceptInvitation(user, invitationId);
    }

    @PostMapping("/api/genealogies/invitations/{invitationId}/reject")
    public MessageResponse rejectInvitation(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long invitationId
    ) {
        return inviteLinkService.rejectInvitation(user, invitationId);
    }
}
