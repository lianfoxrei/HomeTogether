package com.hometogether.genealogy.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyNote;
import com.hometogether.genealogy.entity.GenealogyPerson;
import com.hometogether.genealogy.entity.GenealogyPersonMergeHistory;
import com.hometogether.genealogy.entity.GenealogyRelationship;
import com.hometogether.genealogy.entity.GenealogyRepresentativeChangeRequest;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyNoteRepository;
import com.hometogether.genealogy.repository.GenealogyPersonMergeHistoryRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyRelationshipRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyRepresentativeChangeRequestRepository;
import com.hometogether.notification.service.NotificationService;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class GenealogyAdvancedService {

    public record CreateNoteRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        @NotBlank String content
    ) {}

    public record NoteItem(
        Long id,
        Long personId,
        String title,
        String content,
        Long createdBy,
        String createdByName,
        Instant createdAt
    ) {}

    public record MergePersonsRequest(
        @NotNull Long sourcePersonId,
        @NotNull Long targetPersonId
    ) {}

    public record RequestRepChangeRequest(
        @NotNull Long familyId,
        @NotNull Long proposedRepresentativeUserId,
        @Size(max = 500) String reason
    ) {}

    public record RepChangeItem(
        Long id,
        Long genealogyFamilyId,
        Long currentRepresentativeId,
        Long proposedRepresentativeId,
        Instant currentRepConsentedAt,
        Instant proposedRepConsentedAt,
        String status,
        String reason,
        Instant createdAt
    ) {}

    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final GenealogyFamilyMemberRepository genealogyFamilyMemberRepository;
    private final GenealogyPersonRepository genealogyPersonRepository;
    private final GenealogyRelationshipRepository genealogyRelationshipRepository;
    private final GenealogyNoteRepository genealogyNoteRepository;
    private final GenealogyPersonMergeHistoryRepository mergeHistoryRepository;
    private final GenealogyRepresentativeChangeRequestRepository repChangeRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    public GenealogyAdvancedService(
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        GenealogyFamilyMemberRepository genealogyFamilyMemberRepository,
        GenealogyPersonRepository genealogyPersonRepository,
        GenealogyRelationshipRepository genealogyRelationshipRepository,
        GenealogyNoteRepository genealogyNoteRepository,
        GenealogyPersonMergeHistoryRepository mergeHistoryRepository,
        GenealogyRepresentativeChangeRequestRepository repChangeRepository,
        FamilyMemberRepository familyMemberRepository,
        UserRepository userRepository,
        AuditService auditService,
        NotificationService notificationService,
        ObjectMapper objectMapper
    ) {
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.genealogyFamilyMemberRepository = genealogyFamilyMemberRepository;
        this.genealogyPersonRepository = genealogyPersonRepository;
        this.genealogyRelationshipRepository = genealogyRelationshipRepository;
        this.genealogyNoteRepository = genealogyNoteRepository;
        this.mergeHistoryRepository = mergeHistoryRepository;
        this.repChangeRepository = repChangeRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<NoteItem> listPersonNotes(CurrentUser currentUser, Long genealogyId, Long personId) {
        requireGenealogyRole(currentUser.userId(), genealogyId);
        return genealogyNoteRepository
            .findAllByGenealogyIdAndPersonIdAndDeletedAtIsNullOrderByCreatedAtDesc(genealogyId, personId)
            .stream()
            .map(n -> {
                String creator = userRepository.findById(n.getCreatedBy()).map(User::getFullName).orElse("Member");
                return new NoteItem(n.getId(), n.getPersonId(), n.getTitle(), n.getContent(), n.getCreatedBy(), creator, n.getCreatedAt());
            })
            .toList();
    }

    @Transactional
    public NoteItem addPersonNote(CurrentUser currentUser, Long genealogyId, Long personId, CreateNoteRequest req) {
        String role = requireGenealogyRole(currentUser.userId(), genealogyId);
        if ("VIEWER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot add genealogy notes.");
        }
        genealogyPersonRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(personId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));

        GenealogyNote note = new GenealogyNote();
        note.setGenealogyId(genealogyId);
        note.setPersonId(personId);
        note.setTitle(req.title().trim());
        note.setContent(req.content().trim());
        note.setCreatedBy(currentUser.userId());
        note = genealogyNoteRepository.save(note);

        String creator = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("Member");
        return new NoteItem(note.getId(), note.getPersonId(), note.getTitle(), note.getContent(), note.getCreatedBy(), creator, note.getCreatedAt());
    }

    @Transactional
    public MessageResponse mergePersons(CurrentUser currentUser, Long genealogyId, MergePersonsRequest req) {
        String role = requireGenealogyRole(currentUser.userId(), genealogyId);
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER or ADMIN can merge duplicate profiles.");
        }
        if (Objects.equals(req.sourcePersonId(), req.targetPersonId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot merge a person into themselves.");
        }

        GenealogyPerson source = genealogyPersonRepository
            .findByIdAndGenealogyIdAndDeletedAtIsNull(req.sourcePersonId(), genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Source person not found."));
        GenealogyPerson target = genealogyPersonRepository
            .findByIdAndGenealogyIdAndDeletedAtIsNull(req.targetPersonId(), genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target person not found."));

        // Preserve missing biographical fields on target
        if (target.getBirthDate() == null && source.getBirthDate() != null) target.setBirthDate(source.getBirthDate());
        if (target.getDeathDate() == null && source.getDeathDate() != null) target.setDeathDate(source.getDeathDate());
        if (target.getBirthPlace() == null && source.getBirthPlace() != null) target.setBirthPlace(source.getBirthPlace());
        if (target.getBiography() == null && source.getBiography() != null) target.setBiography(source.getBiography());
        genealogyPersonRepository.save(target);

        // Re-link relationships from source -> target without creating self-loops or duplicates
        List<GenealogyRelationship> rels = genealogyRelationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId);
        int transferredRels = 0;
        for (GenealogyRelationship r : rels) {
            boolean touchesSource = Objects.equals(r.getPersonId(), source.getId())
                || Objects.equals(r.getRelatedPersonId(), source.getId());
            if (!touchesSource) continue;

            Long newA = Objects.equals(r.getPersonId(), source.getId()) ? target.getId() : r.getPersonId();
            Long newB = Objects.equals(r.getRelatedPersonId(), source.getId()) ? target.getId() : r.getRelatedPersonId();

            if (Objects.equals(newA, newB)) {
                r.setDeletedAt(Instant.now());
                genealogyRelationshipRepository.save(r);
                continue;
            }
            if ("SPOUSE".equals(r.getRelationshipType()) && newA > newB) {
                Long tmp = newA;
                newA = newB;
                newB = tmp;
            }
            boolean duplicateExists = genealogyRelationshipRepository
                .existsByGenealogyIdAndPersonIdAndRelatedPersonIdAndRelationshipTypeAndDeletedAtIsNull(
                    genealogyId, newA, newB, r.getRelationshipType()
                );
            if (duplicateExists) {
                r.setDeletedAt(Instant.now());
            } else {
                r.setPersonId(newA);
                r.setRelatedPersonId(newB);
                transferredRels++;
            }
            genealogyRelationshipRepository.save(r);
        }

        // Preserve notes
        List<GenealogyNote> notes = genealogyNoteRepository
            .findAllByGenealogyIdAndPersonIdAndDeletedAtIsNullOrderByCreatedAtDesc(genealogyId, source.getId());
        for (GenealogyNote n : notes) {
            n.setPersonId(target.getId());
            genealogyNoteRepository.save(n);
        }

        // Soft-delete source profile
        source.setDeletedAt(Instant.now());
        genealogyPersonRepository.save(source);

        // Record merge history snapshot
        String snapshotJson;
        try {
            snapshotJson = objectMapper.writeValueAsString(Map.of(
                "sourceFullName", source.getFullName(),
                "targetFullName", target.getFullName(),
                "transferredRelationships", transferredRels,
                "transferredNotes", notes.size()
            ));
        } catch (Exception ex) {
            snapshotJson = "{}";
        }

        GenealogyPersonMergeHistory history = new GenealogyPersonMergeHistory();
        history.setGenealogyId(genealogyId);
        history.setSourcePersonId(source.getId());
        history.setTargetPersonId(target.getId());
        history.setMergedBy(currentUser.userId());
        history.setMergeSnapshot(snapshotJson);
        mergeHistoryRepository.save(history);

        auditService.log(
            currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_PERSON_MERGED",
            "GENEALOGY_PERSON", target.getId(), null, null, "SUCCESS", "Merged person #" + source.getId() + " into #" + target.getId()
        );
        return new MessageResponse("Profiles merged successfully while preserving relationships and notes.");
    }

    /**
     * Policy P2: Changing a Family's representative in a Genealogy requires mutual consent
     * of both current and proposed representatives.
     */
    @Transactional
    public RepChangeItem requestRepresentativeChange(CurrentUser currentUser, Long genealogyId, RequestRepChangeRequest req) {
        GenealogyFamily link = genealogyFamilyRepository
            .findByGenealogyIdAndFamilyIdAndStatus(genealogyId, req.familyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Active family link not found."));

        if (Objects.equals(link.getRepresentativeUserId(), req.proposedRepresentativeUserId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Proposed user is already the representative.");
        }
        // Proposed user must be an active member of that Family
        familyMemberRepository.findByFamilyIdAndUserIdAndStatus(req.familyId(), req.proposedRepresentativeUserId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Proposed representative must be an active member of the family."));

        boolean isCurrent = Objects.equals(currentUser.userId(), link.getRepresentativeUserId());
        boolean isProposed = Objects.equals(currentUser.userId(), req.proposedRepresentativeUserId());
        if (!isCurrent && !isProposed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the current or proposed representative can initiate this change.");
        }

        Instant now = Instant.now();
        GenealogyRepresentativeChangeRequest change = new GenealogyRepresentativeChangeRequest();
        change.setGenealogyFamilyId(link.getId());
        change.setCurrentRepresentativeId(link.getRepresentativeUserId());
        change.setProposedRepresentativeId(req.proposedRepresentativeUserId());
        change.setRequestedBy(currentUser.userId());
        change.setReason(req.reason());
        if (isCurrent) change.setCurrentRepConsentedAt(now);
        if (isProposed) change.setProposedRepConsentedAt(now);
        change.setStatus("PENDING");
        change = repChangeRepository.save(change);

        Long otherUserId = isCurrent ? req.proposedRepresentativeUserId() : link.getRepresentativeUserId();
        notificationService.create(
            otherUserId, "GENEALOGY_REP_CHANGE",
            "Yêu cầu đổi đại diện gia phả",
            "Vui lòng xác nhận đồng thuận thay đổi người đại diện gia đình trong gia phả.",
            "GENEALOGY", genealogyId
        );

        return toRepItem(change);
    }

    @Transactional
    public RepChangeItem consentRepresentativeChange(CurrentUser currentUser, Long genealogyId, Long requestId) {
        GenealogyRepresentativeChangeRequest change = repChangeRepository.findByIdAndStatus(requestId, "PENDING")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pending representative change request not found."));

        GenealogyFamily link = genealogyFamilyRepository.findById(change.getGenealogyFamilyId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family link not found."));
        if (!Objects.equals(link.getGenealogyId(), genealogyId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request does not belong to this genealogy.");
        }

        Instant now = Instant.now();
        if (Objects.equals(currentUser.userId(), change.getCurrentRepresentativeId())) {
            change.setCurrentRepConsentedAt(now);
        } else if (Objects.equals(currentUser.userId(), change.getProposedRepresentativeId())) {
            change.setProposedRepConsentedAt(now);
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a party to this representative change.");
        }

        if (change.getCurrentRepConsentedAt() != null && change.getProposedRepConsentedAt() != null) {
            change.setStatus("APPROVED");
            change.setResolvedAt(now);
            link.setRepresentativeUserId(change.getProposedRepresentativeId());
            genealogyFamilyRepository.save(link);
            auditService.log(
                currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_REPRESENTATIVE_CHANGED",
                "GENEALOGY_FAMILY", link.getId(), null, null, "SUCCESS", "Mutual consent completed"
            );
        }

        return toRepItem(repChangeRepository.save(change));
    }

    private String requireGenealogyRole(Long userId, Long genealogyId) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        if (Objects.equals(g.getOwnerUserId(), userId)) return "OWNER";
        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        for (GenealogyFamily link : links) {
            if (Objects.equals(link.getRepresentativeUserId(), userId)) return "ADMIN";
        }
        return genealogyFamilyMemberRepository
            .findAllByUserIdAndStatus(userId, "ACTIVE").stream()
            .filter(m -> links.stream().anyMatch(l -> Objects.equals(l.getId(), m.getGenealogyFamilyId())))
            .map(com.hometogether.user.entity.GenealogyFamilyMember::getRole)
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this genealogy."));
    }

    private RepChangeItem toRepItem(GenealogyRepresentativeChangeRequest c) {
        return new RepChangeItem(
            c.getId(), c.getGenealogyFamilyId(), c.getCurrentRepresentativeId(),
            c.getProposedRepresentativeId(), c.getCurrentRepConsentedAt(),
            c.getProposedRepConsentedAt(), c.getStatus(), c.getReason(), c.getCreatedAt()
        );
    }
}
