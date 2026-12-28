package com.hometogether.genealogy.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.genealogy.dto.GenealogyDtos.PersonItem;
import com.hometogether.genealogy.service.GenealogyGovernanceExtraService;
import com.hometogether.genealogy.service.GenealogyGovernanceExtraService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/genealogies/{genealogyId}")
public class GenealogyGovernanceExtraController {

    private final GenealogyGovernanceExtraService extraService;

    public GenealogyGovernanceExtraController(GenealogyGovernanceExtraService extraService) {
        this.extraService = extraService;
    }

    @PatchMapping("/persons/{personId}")
    public PersonItem updatePerson(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @Valid @RequestBody UpdatePersonRequest request
    ) {
        return extraService.updatePerson(currentUser, genealogyId, personId, request);
    }

    @DeleteMapping("/persons/{personId}/notes/{noteId}")
    public MessageResponse deleteNote(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @PathVariable Long noteId
    ) {
        return extraService.deleteNote(currentUser, genealogyId, personId, noteId);
    }

    @GetMapping("/events")
    public List<GenealogyEventItem> listEvents(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId
    ) {
        return extraService.listEvents(currentUser, genealogyId);
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public GenealogyEventItem createEvent(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody CreateGenealogyEventRequest request
    ) {
        return extraService.createEvent(currentUser, genealogyId, request);
    }

    @GetMapping("/links/requests")
    public List<LinkRequestItem> listLinkRequests(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId
    ) {
        return extraService.listPendingLinkRequests(currentUser, genealogyId);
    }

    @PostMapping("/links/{requestId}/reject")
    public MessageResponse rejectLinkRequest(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long requestId
    ) {
        return extraService.rejectLinkRequest(currentUser, genealogyId, requestId);
    }

    @PostMapping("/transfer-owner")
    public MessageResponse transferOwner(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody TransferOwnerRequest request
    ) {
        return extraService.transferOwner(currentUser, genealogyId, request);
    }
}
