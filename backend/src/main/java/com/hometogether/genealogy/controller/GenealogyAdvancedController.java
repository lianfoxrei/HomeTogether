package com.hometogether.genealogy.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.genealogy.service.GenealogyAdvancedService;
import com.hometogether.genealogy.service.GenealogyAdvancedService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/genealogies/{genealogyId}")
public class GenealogyAdvancedController {

    private final GenealogyAdvancedService advancedService;

    public GenealogyAdvancedController(GenealogyAdvancedService advancedService) {
        this.advancedService = advancedService;
    }

    @GetMapping("/persons/{personId}/notes")
    public List<NoteItem> listNotes(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long personId
    ) {
        return advancedService.listPersonNotes(currentUser, genealogyId, personId);
    }

    @PostMapping("/persons/{personId}/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public NoteItem addNote(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @Valid @RequestBody CreateNoteRequest request
    ) {
        return advancedService.addPersonNote(currentUser, genealogyId, personId, request);
    }

    @PostMapping("/persons/merge")
    public MessageResponse mergePersons(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody MergePersonsRequest request
    ) {
        return advancedService.mergePersons(currentUser, genealogyId, request);
    }

    @PostMapping("/representatives/change-request")
    @ResponseStatus(HttpStatus.CREATED)
    public RepChangeItem requestRepChange(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody RequestRepChangeRequest request
    ) {
        return advancedService.requestRepresentativeChange(currentUser, genealogyId, request);
    }

    @PostMapping("/representatives/change-requests/{requestId}/consent")
    public RepChangeItem consentRepChange(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long requestId
    ) {
        return advancedService.consentRepresentativeChange(currentUser, genealogyId, requestId);
    }
}
