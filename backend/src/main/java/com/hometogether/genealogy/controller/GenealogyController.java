package com.hometogether.genealogy.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.genealogy.dto.GenealogyDtos.*;
import com.hometogether.genealogy.service.GenealogyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/genealogies")
public class GenealogyController {

    private final GenealogyService genealogyService;

    public GenealogyController(GenealogyService genealogyService) {
        this.genealogyService = genealogyService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GenealogySummary create(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody CreateGenealogyRequest request
    ) {
        return genealogyService.createGenealogy(currentUser, request);
    }

    @GetMapping
    public List<GenealogySummary> listMyGenealogies(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestParam(required = false) Long familyId
    ) {
        return genealogyService.listMyGenealogies(currentUser, familyId);
    }

    @GetMapping("/{genealogyId}/tree")
    public TreeResponse getTree(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId
    ) {
        return genealogyService.getTree(currentUser, genealogyId);
    }

    @PostMapping("/{genealogyId}/links/request")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageResponse requestLink(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody RequestLinkRequest request
    ) {
        return genealogyService.requestFamilyLink(currentUser, genealogyId, request);
    }

    @PostMapping("/{genealogyId}/links/{requestId}/approve")
    public MessageResponse approveLink(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long requestId
    ) {
        return genealogyService.approveFamilyLink(currentUser, genealogyId, requestId);
    }

    @DeleteMapping("/{genealogyId}/links/families/{familyId}")
    public MessageResponse unlinkFamily(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long familyId
    ) {
        return genealogyService.unlinkFamily(currentUser, genealogyId, familyId);
    }

    @PostMapping("/{genealogyId}/persons")
    @ResponseStatus(HttpStatus.CREATED)
    public PersonItem addPerson(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody CreatePersonRequest request
    ) {
        return genealogyService.addPerson(currentUser, genealogyId, request);
    }

    @DeleteMapping("/{genealogyId}/persons/{personId}")
    public MessageResponse deletePerson(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @RequestParam(required = false) String reason
    ) {
        return genealogyService.softDeletePerson(currentUser, genealogyId, personId, reason);
    }

    @DeleteMapping("/{genealogyId}/persons/{personId}/descendants")
    public MessageResponse deleteBranchWithDescendants(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long personId,
        @RequestParam(required = false) String reason
    ) {
        return genealogyService.softDeleteBranchWithDescendants(currentUser, genealogyId, personId, reason);
    }

    @PostMapping("/{genealogyId}/relations/parent-child")
    @ResponseStatus(HttpStatus.CREATED)
    public RelationshipItem addParentChild(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody CreateParentChildRequest request
    ) {
        return genealogyService.addParentChild(currentUser, genealogyId, request);
    }

    @PostMapping("/{genealogyId}/relations/spouse")
    @ResponseStatus(HttpStatus.CREATED)
    public RelationshipItem addSpouse(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody CreateSpouseRequest request
    ) {
        return genealogyService.addSpouse(currentUser, genealogyId, request);
    }

    @GetMapping("/{genealogyId}/trash")
    public List<TrashItemDto> listTrash(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId
    ) {
        return genealogyService.listTrash(currentUser, genealogyId);
    }

    @PostMapping("/{genealogyId}/trash/{trashId}/restore")
    public MessageResponse restoreTrash(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long trashId
    ) {
        return genealogyService.restoreTrashItem(currentUser, genealogyId, trashId);
    }

    @DeleteMapping("/{genealogyId}/trash/{trashId}/permanent")
    public MessageResponse permanentDeleteTrash(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long trashId
    ) {
        return genealogyService.permanentDeleteTrashItem(currentUser, genealogyId, trashId);
    }

    @GetMapping("/{genealogyId}/votes")
    public List<VoteItem> listVotes(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId
    ) {
        return genealogyService.listVotes(currentUser, genealogyId);
    }

    @PostMapping("/{genealogyId}/votes")
    @ResponseStatus(HttpStatus.CREATED)
    public VoteItem openVote(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @Valid @RequestBody OpenVoteRequest request
    ) {
        return genealogyService.openVote(currentUser, genealogyId, request);
    }

    @PostMapping("/{genealogyId}/votes/{voteId}/ballots")
    public VoteItem castBallot(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @PathVariable Long voteId,
        @Valid @RequestBody CastBallotRequest request
    ) {
        return genealogyService.castBallot(currentUser, genealogyId, voteId, request);
    }
}
