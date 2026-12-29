package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.Family;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.genealogy.dto.GenealogyDtos.PersonItem;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyEvent;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyLinkRequest;
import com.hometogether.genealogy.entity.GenealogyNote;
import com.hometogether.genealogy.entity.GenealogyOwnerHistory;
import com.hometogether.genealogy.entity.GenealogyPerson;
import com.hometogether.genealogy.entity.GenealogyRelationship;
import com.hometogether.genealogy.entity.GenealogyTrashItem;
import com.hometogether.genealogy.repository.GenealogyEventRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyLinkRequestRepository;
import com.hometogether.genealogy.repository.GenealogyNoteRepository;
import com.hometogether.genealogy.repository.GenealogyOwnerHistoryRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyRelationshipRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyTrashItemRepository;
import com.hometogether.notification.service.NotificationService;
import com.hometogether.user.entity.GenealogyFamilyMember;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;

@Service
public class GenealogyGovernanceExtraService {

    public record UpdatePersonRequest(
        @Size(min = 1, max = 200) String fullName,
        @Size(max = 200) String alternateName,
        String gender,
        Integer birthOrder,
        LocalDate birthDate,
        @Size(max = 50) String lunarBirthDate,
        LocalDate deathDate,
        @Size(max = 50) String lunarDeathDate,
        @Size(max = 255) String birthPlace,
        @Size(max = 255) String deathPlace,
        @Size(max = 255) String burialPlace,
        @Size(max = 200) String occupation,
        @Size(max = 30) String phone,
        @Size(max = 255) String address,
        String biography,
        Boolean living,
        String parentType
    ) {
        public UpdatePersonRequest(
            String fullName, String alternateName, String gender, Integer birthOrder,
            LocalDate birthDate, String lunarBirthDate, LocalDate deathDate, String lunarDeathDate,
            String birthPlace, String deathPlace, String burialPlace,
            String occupation, String phone, String address, String biography, Boolean living
        ) {
            this(fullName, alternateName, gender, birthOrder, birthDate, lunarBirthDate, deathDate, lunarDeathDate,
                birthPlace, deathPlace, burialPlace, occupation, phone, address, biography, living, null);
        }
    }

    public record CreateGenealogyEventRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        String description,
        @Size(max = 50) String eventType,
        LocalDate eventDate,
        @Size(max = 255) String location
    ) {}

    public record GenealogyEventItem(
        Long id,
        String title,
        String description,
        String eventType,
        LocalDate eventDate,
        String location,
        Long createdBy,
        Instant createdAt
    ) {}

    public record LinkRequestItem(
        Long id,
        Long familyId,
        String familyName,
        String relationshipLabel,
        Long requestedBy,
        String status,
        Instant createdAt
    ) {}

    public record TransferOwnerRequest(
        @NotNull Long newOwnerUserId,
        @Size(max = 500) String reason
    ) {}

    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final GenealogyFamilyMemberRepository genealogyFamilyMemberRepository;
    private final GenealogyPersonRepository genealogyPersonRepository;
    private final GenealogyNoteRepository genealogyNoteRepository;
    private final GenealogyTrashItemRepository genealogyTrashItemRepository;
    private final GenealogyEventRepository genealogyEventRepository;
    private final GenealogyLinkRequestRepository genealogyLinkRequestRepository;
    private final GenealogyOwnerHistoryRepository genealogyOwnerHistoryRepository;
    private final FamilyRepository familyRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    @Autowired(required = false)
    private FamilyMemberRepository familyMemberRepository;

    @Autowired(required = false)
    private GenealogyRelationshipRepository relationshipRepository;

    public GenealogyGovernanceExtraService(
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        GenealogyFamilyMemberRepository genealogyFamilyMemberRepository,
        GenealogyPersonRepository genealogyPersonRepository,
        GenealogyNoteRepository genealogyNoteRepository,
        GenealogyTrashItemRepository genealogyTrashItemRepository,
        GenealogyEventRepository genealogyEventRepository,
        GenealogyLinkRequestRepository genealogyLinkRequestRepository,
        GenealogyOwnerHistoryRepository genealogyOwnerHistoryRepository,
        FamilyRepository familyRepository,
        AuditService auditService,
        NotificationService notificationService
    ) {
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.genealogyFamilyMemberRepository = genealogyFamilyMemberRepository;
        this.genealogyPersonRepository = genealogyPersonRepository;
        this.genealogyNoteRepository = genealogyNoteRepository;
        this.genealogyTrashItemRepository = genealogyTrashItemRepository;
        this.genealogyEventRepository = genealogyEventRepository;
        this.genealogyLinkRequestRepository = genealogyLinkRequestRepository;
        this.genealogyOwnerHistoryRepository = genealogyOwnerHistoryRepository;
        this.familyRepository = familyRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    /**
     * SRS 19.3: OWNER, representative ADMIN, and EDITOR can edit a person's profile with audit trail.
     */
    @Transactional
    public PersonItem updatePerson(CurrentUser currentUser, Long genealogyId, Long personId, UpdatePersonRequest req) {
        String role = requireRole(currentUser.userId(), genealogyId);
        if ("VIEWER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot edit genealogy profiles.");
        }
        GenealogyPerson p = genealogyPersonRepository
            .findByIdAndGenealogyIdAndDeletedAtIsNull(personId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));

        String beforeSummary = p.getFullName();
        boolean nextLiving = req.living() != null ? req.living() : p.isLiving();
        LocalDate nextBirth = req.birthDate() != null ? req.birthDate() : p.getBirthDate();
        LocalDate nextDeath = nextLiving ? null : (req.deathDate() != null ? req.deathDate() : p.getDeathDate());
        Integer nextOrder = req.birthOrder() != null ? req.birthOrder() : p.getBirthOrder();
        String nextPhone = req.phone() != null ? req.phone() : p.getPhone();
        GenealogyService.validatePersonFields(nextBirth, nextDeath, nextOrder, nextPhone);

        // Validate duplicate birthOrder among siblings sharing any parent
        if (nextOrder != null && relationshipRepository != null) {
            List<GenealogyRelationship> allRels = relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId);
            List<Long> myParentIds = allRels.stream()
                .filter(r -> "PARENT".equals(r.getRelationshipType()) && Objects.equals(r.getRelatedPersonId(), personId))
                .map(GenealogyRelationship::getPersonId)
                .distinct()
                .toList();
            if (!myParentIds.isEmpty()) {
                List<Long> siblingIds = allRels.stream()
                    .filter(r -> "PARENT".equals(r.getRelationshipType())
                        && myParentIds.contains(r.getPersonId())
                        && !Objects.equals(r.getRelatedPersonId(), personId))
                    .map(GenealogyRelationship::getRelatedPersonId)
                    .distinct()
                    .toList();
                if (!siblingIds.isEmpty()) {
                    boolean dup = genealogyPersonRepository.findAllById(siblingIds).stream()
                        .anyMatch(s -> s.getDeletedAt() == null && s.getMergedIntoPersonId() == null
                            && Objects.equals(s.getBirthOrder(), nextOrder));
                    if (dup) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "BIRTH_ORDER_DUPLICATE:" + nextOrder);
                    }
                }
            }
        }

        // Update parent-child relationship type if provided
        if (req.parentType() != null && !req.parentType().isBlank() && relationshipRepository != null) {
            String normalizedPt = req.parentType().trim().toUpperCase();
            if (!java.util.Set.of("BIOLOGICAL", "ADOPTED", "OUT_OF_WEDLOCK").contains(normalizedPt)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid parent-child relationship type.");
            }
            List<GenealogyRelationship> incoming = relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId).stream()
                .filter(r -> "PARENT".equals(r.getRelationshipType()) && Objects.equals(r.getRelatedPersonId(), personId))
                .toList();
            for (GenealogyRelationship rel : incoming) {
                rel.setParentType(normalizedPt);
            }
            if (!incoming.isEmpty()) {
                relationshipRepository.saveAll(incoming);
            }
        }

        if (req.fullName() != null && !req.fullName().isBlank()) p.setFullName(req.fullName().trim());
        if (req.alternateName() != null) p.setAlternateName(req.alternateName().isBlank() ? null : req.alternateName().trim());
        if (req.gender() != null && !req.gender().isBlank()) p.setGender(req.gender().trim().toUpperCase());
        if (req.birthOrder() != null) p.setBirthOrder(req.birthOrder());
        if (req.birthDate() != null) p.setBirthDate(req.birthDate());
        if (req.lunarBirthDate() != null) p.setLunarBirthDate(req.lunarBirthDate().isBlank() ? null : req.lunarBirthDate().trim());
        if (nextLiving) {
            p.setDeathDate(null);
            p.setLunarDeathDate(null);
            p.setDeathPlace(null);
            p.setBurialPlace(null);
        } else {
            if (req.deathDate() != null) p.setDeathDate(req.deathDate());
            if (req.lunarDeathDate() != null) p.setLunarDeathDate(req.lunarDeathDate().isBlank() ? null : req.lunarDeathDate().trim());
            if (req.deathPlace() != null) p.setDeathPlace(req.deathPlace().isBlank() ? null : req.deathPlace().trim());
            if (req.burialPlace() != null) p.setBurialPlace(req.burialPlace().isBlank() ? null : req.burialPlace().trim());
        }
        if (req.birthPlace() != null) p.setBirthPlace(req.birthPlace().isBlank() ? null : req.birthPlace().trim());
        if (req.occupation() != null) p.setOccupation(req.occupation().isBlank() ? null : req.occupation().trim());
        if (req.phone() != null) p.setPhone(req.phone().isBlank() ? null : req.phone().trim());
        if (req.address() != null) p.setAddress(req.address().isBlank() ? null : req.address().trim());
        if (req.biography() != null) p.setBiography(req.biography().isBlank() ? null : req.biography().trim());
        p.setLiving(nextLiving);
        p = genealogyPersonRepository.save(p);

        auditService.log(
            currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_PERSON_UPDATED",
            "GENEALOGY_PERSON", p.getId(), beforeSummary, p.getFullName(), "SUCCESS", null
        );
        String avatarUrl = (p.getAvatarExternalUrl() != null && !p.getAvatarExternalUrl().isBlank())
            ? p.getAvatarExternalUrl()
            : (p.getAvatarMediaId() == null ? null
                : MediaStorageService.refreshIfSignedMediaUrl("/api/media/download/" + p.getAvatarMediaId()));
        return new PersonItem(
            p.getId(), p.getFullName(), p.getAlternateName(), p.getGender(), p.getBirthOrder(),
            p.getBirthDate(), p.getLunarBirthDate(), p.getDeathDate(), p.getLunarDeathDate(),
            p.getBirthPlace(), p.getDeathPlace(), p.getBurialPlace(),
            p.getOccupation(), p.getPhone(), p.getAddress(), p.getBiography(), avatarUrl, p.isLiving()
        );
    }

    /**
     * SRS 21.2 & Policy P3/P8: Only OWNER or ADMIN can soft-delete a note (30-day trash). EDITOR cannot delete.
     */
    @Transactional
    public MessageResponse deleteNote(CurrentUser currentUser, Long genealogyId, Long personId, Long noteId) {
        String role = requireRole(currentUser.userId(), genealogyId);
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER or ADMIN can delete notes.");
        }
        GenealogyNote note = genealogyNoteRepository.findById(noteId)
            .filter(n -> Objects.equals(n.getGenealogyId(), genealogyId)
                && Objects.equals(n.getPersonId(), personId)
                && n.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Note not found."));

        Instant now = Instant.now();
        note.setDeletedAt(now);
        genealogyNoteRepository.save(note);

        GenealogyTrashItem trash = new GenealogyTrashItem();
        trash.setGenealogyId(genealogyId);
        trash.setEntityType("NOTE");
        trash.setEntityId(note.getId());
        trash.setDeletedBy(currentUser.userId());
        trash.setDeletedAt(now);
        trash.setExpiresAt(now.plus(30, ChronoUnit.DAYS));
        genealogyTrashItemRepository.save(trash);

        auditService.log(
            currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_NOTE_DELETED",
            "GENEALOGY_NOTE", note.getId(), null, null, "SUCCESS", null
        );
        return new MessageResponse("Note moved to 30-day trash.");
    }

    @Transactional(readOnly = true)
    public List<GenealogyEventItem> listEvents(CurrentUser currentUser, Long genealogyId) {
        requireRole(currentUser.userId(), genealogyId);
        return genealogyEventRepository
            .findAllByGenealogyIdAndDeletedAtIsNullOrderByEventDateDescCreatedAtDesc(genealogyId)
            .stream()
            .map(e -> new GenealogyEventItem(
                e.getId(), e.getTitle(), e.getDescription(), e.getEventType(),
                e.getEventDate(), e.getLocation(), e.getCreatedBy(), e.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public GenealogyEventItem createEvent(CurrentUser currentUser, Long genealogyId, CreateGenealogyEventRequest req) {
        String role = requireRole(currentUser.userId(), genealogyId);
        if ("VIEWER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot create genealogy events.");
        }
        GenealogyEvent ev = new GenealogyEvent();
        ev.setGenealogyId(genealogyId);
        ev.setTitle(req.title().trim());
        ev.setDescription(req.description() != null ? req.description().trim() : null);
        ev.setEventType(req.eventType() != null && !req.eventType().isBlank() ? req.eventType().trim().toUpperCase() : "OTHER");
        ev.setEventDate(req.eventDate());
        ev.setLocation(req.location() != null ? req.location().trim() : null);
        ev.setCreatedBy(currentUser.userId());
        ev = genealogyEventRepository.save(ev);

        return new GenealogyEventItem(
            ev.getId(), ev.getTitle(), ev.getDescription(), ev.getEventType(),
            ev.getEventDate(), ev.getLocation(), ev.getCreatedBy(), ev.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<LinkRequestItem> listPendingLinkRequests(CurrentUser currentUser, Long genealogyId) {
        String role = requireRole(currentUser.userId(), genealogyId);
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER or ADMIN can review link requests.");
        }
        return genealogyLinkRequestRepository
            .findAllByGenealogyIdAndStatusOrderByCreatedAtDesc(genealogyId, "PENDING")
            .stream()
            .map(r -> {
                String famName = familyRepository.findById(r.getFamilyId()).map(Family::getName).orElse("Family #" + r.getFamilyId());
                return new LinkRequestItem(
                    r.getId(), r.getFamilyId(), famName, r.getRelationshipLabel(),
                    r.getRequestedBy(), r.getStatus(), r.getCreatedAt()
                );
            })
            .toList();
    }

    @Transactional
    public MessageResponse rejectLinkRequest(CurrentUser currentUser, Long genealogyId, Long requestId) {
        String role = requireRole(currentUser.userId(), genealogyId);
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER or ADMIN can reject link requests.");
        }
        GenealogyLinkRequest req = genealogyLinkRequestRepository.findByIdAndGenealogyId(requestId, genealogyId)
            .filter(r -> "PENDING".equals(r.getStatus()))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pending link request not found."));
        req.setStatus("REJECTED");
        req.setReviewedBy(currentUser.userId());
        req.setReviewedAt(Instant.now());
        genealogyLinkRequestRepository.save(req);

        auditService.log(
            currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_LINK_REJECTED",
            "GENEALOGY_LINK_REQUEST", req.getId(), null, null, "SUCCESS", null
        );
        return new MessageResponse("Link request rejected.");
    }

    /**
     * SRS 15.1 & 36.1: Voluntary transfer of Genealogy OWNER to an active representative ADMIN.
     */
    @Transactional
    public MessageResponse transferOwner(CurrentUser currentUser, Long genealogyId, TransferOwnerRequest req) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        if (!Objects.equals(g.getOwnerUserId(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the current Genealogy OWNER can transfer ownership.");
        }
        if (Objects.equals(req.newOwnerUserId(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You are already the owner.");
        }

        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        boolean isEligibleAdmin = links.stream()
            .anyMatch(l -> Objects.equals(l.getRepresentativeUserId(), req.newOwnerUserId()));
        boolean isEligibleMember = isEligibleAdmin
            || genealogyFamilyMemberRepository.findAllByUserIdAndStatus(req.newOwnerUserId(), "ACTIVE").stream()
                .anyMatch(m -> links.stream().anyMatch(l -> Objects.equals(l.getId(), m.getGenealogyFamilyId())))
            || (familyMemberRepository != null && links.stream().anyMatch(l ->
                familyMemberRepository.findByFamilyIdAndUserIdAndStatus(l.getFamilyId(), req.newOwnerUserId(), "ACTIVE").isPresent()
            ));
        if (!isEligibleMember) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "New owner must be an active ADMIN or member of a linked family."
            );
        }

        Long oldOwnerId = g.getOwnerUserId();
        g.setOwnerUserId(req.newOwnerUserId());
        genealogyRepository.save(g);

        GenealogyOwnerHistory hist = new GenealogyOwnerHistory();
        hist.setGenealogyId(genealogyId);
        hist.setOldOwnerId(oldOwnerId);
        hist.setNewOwnerId(req.newOwnerUserId());
        hist.setTransferType("VOLUNTARY");
        hist.setApprovedBy(currentUser.userId());
        hist.setReason(req.reason());
        genealogyOwnerHistoryRepository.save(hist);

        notificationService.create(
            req.newOwnerUserId(),
            "GENEALOGY_OWNER_TRANSFERRED",
            "Bạn đã trở thành Chủ gia phả",
            "Quyền chủ gia phả \"" + g.getName() + "\" đã được chuyển giao cho bạn.",
            "GENEALOGY",
            genealogyId
        );
        auditService.log(
            currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_OWNER_TRANSFERRED",
            "GENEALOGY", genealogyId, String.valueOf(oldOwnerId), String.valueOf(req.newOwnerUserId()),
            "SUCCESS", req.reason()
        );
        return new MessageResponse("Genealogy ownership transferred successfully.");
    }

    private String requireRole(Long userId, Long genealogyId) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        if (Objects.equals(g.getOwnerUserId(), userId)) return "OWNER";
        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        for (GenealogyFamily link : links) {
            if (Objects.equals(link.getRepresentativeUserId(), userId)) return "ADMIN";
        }
        return genealogyFamilyMemberRepository.findAllByUserIdAndStatus(userId, "ACTIVE").stream()
            .filter(m -> links.stream().anyMatch(l -> Objects.equals(l.getId(), m.getGenealogyFamilyId())))
            .map(GenealogyFamilyMember::getRole)
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this genealogy."));
    }
}
