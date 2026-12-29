package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.genealogy.dto.GenealogyDtos.*;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyLinkRequest;
import com.hometogether.genealogy.entity.GenealogyPerson;
import com.hometogether.genealogy.entity.GenealogyRelationship;
import com.hometogether.genealogy.entity.GenealogyTrashItem;
import com.hometogether.genealogy.entity.GenealogyVote;
import com.hometogether.genealogy.entity.GenealogyVoteBallot;
import com.hometogether.genealogy.entity.GenealogyVoteElectorate;
import com.hometogether.genealogy.repository.GenealogyCategoryRepository;
import com.hometogether.genealogy.repository.GenealogyEventRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyLibraryAlbumRepository;
import com.hometogether.genealogy.repository.GenealogyLibraryItemRepository;
import com.hometogether.genealogy.repository.GenealogyLinkRequestRepository;
import com.hometogether.genealogy.repository.GenealogyNoteRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyPostRepository;
import com.hometogether.genealogy.repository.GenealogyRelationshipRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyTrashItemRepository;
import com.hometogether.genealogy.repository.GenealogyVoteBallotRepository;
import com.hometogether.genealogy.repository.GenealogyVoteElectorateRepository;
import com.hometogether.genealogy.repository.GenealogyVoteRepository;
import com.hometogether.notification.service.NotificationService;
import com.hometogether.user.entity.GenealogyFamilyMember;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Queue;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GenealogyService {

    private static final int TRASH_RETENTION_DAYS = 30;
    private static final Set<Integer> VALID_DURATIONS = Set.of(1, 3, 7);
    private static final Set<String> VALID_VOTE_TYPES = Set.of("DELETE_BRANCH", "DELETE_GENEALOGY", "OWNER_SUCCESSION");

    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final GenealogyFamilyMemberRepository genealogyMemberRepository;
    private final GenealogyLinkRequestRepository linkRequestRepository;
    private final GenealogyPersonRepository personRepository;
    private final GenealogyRelationshipRepository relationshipRepository;
    private final GenealogyTrashItemRepository trashRepository;
    private final GenealogyVoteRepository voteRepository;
    private final GenealogyVoteElectorateRepository electorateRepository;
    private final GenealogyVoteBallotRepository ballotRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Autowired(required = false)
    private NotificationService notificationService;
    @Autowired(required = false)
    private GenealogyCategoryRepository categoryRepository;
    @Autowired(required = false)
    private GenealogyPostRepository postRepository;
    @Autowired(required = false)
    private GenealogyEventRepository eventRepository;
    @Autowired(required = false)
    private GenealogyLibraryAlbumRepository albumRepository;
    @Autowired(required = false)
    private GenealogyLibraryItemRepository libraryItemRepository;
    @Autowired(required = false)
    private GenealogyNoteRepository noteRepository;

    public GenealogyService(
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        GenealogyFamilyMemberRepository genealogyMemberRepository,
        GenealogyLinkRequestRepository linkRequestRepository,
        GenealogyPersonRepository personRepository,
        GenealogyRelationshipRepository relationshipRepository,
        GenealogyTrashItemRepository trashRepository,
        GenealogyVoteRepository voteRepository,
        GenealogyVoteElectorateRepository electorateRepository,
        GenealogyVoteBallotRepository ballotRepository,
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        UserRepository userRepository,
        AuditService auditService
    ) {
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.genealogyMemberRepository = genealogyMemberRepository;
        this.linkRequestRepository = linkRequestRepository;
        this.personRepository = personRepository;
        this.relationshipRepository = relationshipRepository;
        this.trashRepository = trashRepository;
        this.voteRepository = voteRepository;
        this.electorateRepository = electorateRepository;
        this.ballotRepository = ballotRepository;
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional
    public GenealogySummary createGenealogy(CurrentUser currentUser, CreateGenealogyRequest req) {
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(req.familyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember fm = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(family.getId(), currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));

        // P2: Eligible creator is default representative or OWNER/ADMIN
        boolean eligible = Objects.equals(family.getDefaultRepresentativeUserId(), currentUser.userId())
            || fm.isOwner() || fm.hasAdminPrivilege();
        if (!eligible) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the designated Family representative or OWNER/ADMIN can create a Genealogy.");
        }

        Instant now = Instant.now();
        Genealogy g = new Genealogy();
        g.setName(req.name().trim());
        g.setDescription(trimToNull(req.description()));
        g.setCreatedBy(currentUser.userId());
        g.setOwnerUserId(currentUser.userId());
        g.setStatus("ACTIVE");
        g.setOwnerLastActiveAt(now);
        g = genealogyRepository.save(g);

        Long repUserId = family.getDefaultRepresentativeUserId() != null
            ? family.getDefaultRepresentativeUserId()
            : currentUser.userId();

        GenealogyFamily link = new GenealogyFamily();
        link.setGenealogyId(g.getId());
        link.setFamilyId(family.getId());
        link.setRepresentativeUserId(repUserId);
        link.setRelationshipLabel(req.relationshipLabel() != null && !req.relationshipLabel().isBlank()
            ? req.relationshipLabel().trim() : "FOUNDER");
        link.setLinkedBy(currentUser.userId());
        link.setStatus("ACTIVE");
        link = genealogyFamilyRepository.save(link);

        syncFamilyMembersIntoGenealogyLink(link, family.getId());

        auditService.log(currentUser.userId(), "GENEALOGY", g.getId(), "GENEALOGY_CREATED", "GENEALOGY", g.getId(), null, null, "SUCCESS", null);
        return new GenealogySummary(g.getId(), g.getName(), g.getDescription(), g.getOwnerUserId(), g.getCreatedBy(), "OWNER", 1L, g.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<GenealogySummary> listMyGenealogies(CurrentUser currentUser) {
        return listMyGenealogies(currentUser, null);
    }

    @Transactional(readOnly = true)
    public List<GenealogySummary> listMyGenealogies(CurrentUser currentUser, Long familyId) {
        List<Long> scopedFamilyIds;
        if (familyId != null) {
            familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, currentUser.userId(), "ACTIVE")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
            scopedFamilyIds = List.of(familyId);
        } else {
            scopedFamilyIds = familyMemberRepository.findAllByUserIdAndStatus(currentUser.userId(), "ACTIVE")
                .stream().map(FamilyMember::getFamilyId).toList();
        }
        if (scopedFamilyIds.isEmpty()) return List.of();

        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByFamilyIdInAndStatus(scopedFamilyIds, "ACTIVE");
        if (links.isEmpty()) return List.of();

        Set<Long> genIds = links.stream().map(GenealogyFamily::getGenealogyId).collect(Collectors.toSet());
        List<Genealogy> gens = genealogyRepository.findAllById(genIds).stream()
            .filter(g -> g.getDeletedAt() == null && "ACTIVE".equals(g.getStatus()))
            .toList();

        return gens.stream().map(g -> {
            List<GenealogyFamily> activeLinks = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(g.getId(), "ACTIVE");
            String role = resolveEffectiveRole(g, activeLinks, currentUser.userId());
            return new GenealogySummary(
                g.getId(), g.getName(), g.getDescription(), g.getOwnerUserId(), g.getCreatedBy(),
                role, activeLinks.size(), g.getCreatedAt()
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public TreeResponse getTree(CurrentUser currentUser, Long genealogyId) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        List<GenealogyFamily> activeLinks = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        String myRole = resolveEffectiveRole(g, activeLinks, currentUser.userId());
        if (myRole == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this genealogy.");
        }

        Map<Long, Family> families = familyRepository.findAllById(activeLinks.stream().map(GenealogyFamily::getFamilyId).toList())
            .stream().collect(Collectors.toMap(Family::getId, Function.identity()));
        Map<Long, User> reps = userRepository.findAllById(activeLinks.stream().map(GenealogyFamily::getRepresentativeUserId).toList())
            .stream().collect(Collectors.toMap(User::getId, Function.identity()));

        List<LinkedFamilyItem> linkedItems = activeLinks.stream().map(l -> new LinkedFamilyItem(
            l.getId(),
            l.getFamilyId(),
            families.containsKey(l.getFamilyId()) ? families.get(l.getFamilyId()).getName() : "Family",
            l.getRepresentativeUserId(),
            reps.containsKey(l.getRepresentativeUserId()) ? reps.get(l.getRepresentativeUserId()).getFullName() : "",
            l.getRelationshipLabel(),
            l.getLinkedAt()
        )).toList();

        List<PersonItem> persons = personRepository
            .findAllByGenealogyIdAndDeletedAtIsNullAndMergedIntoPersonIdIsNullOrderByBirthDateAscFullNameAsc(genealogyId)
            .stream()
            .map(this::toPersonItem)
            .toList();

        List<RelationshipItem> rels = relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId)
            .stream()
            .map(r -> new RelationshipItem(r.getId(), r.getPersonId(), r.getRelatedPersonId(), r.getRelationshipType(), r.getParentType()))
            .toList();

        GenealogySummary summary = new GenealogySummary(
            g.getId(), g.getName(), g.getDescription(), g.getOwnerUserId(), g.getCreatedBy(),
            myRole, activeLinks.size(), g.getCreatedAt()
        );
        return new TreeResponse(summary, linkedItems, persons, rels);
    }

    @Transactional
    public MessageResponse requestFamilyLink(CurrentUser currentUser, Long genealogyId, RequestLinkRequest req) {
        genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(req.familyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember fm = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(family.getId(), currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
        if (!fm.isOwner() && !fm.hasAdminPrivilege() && !Objects.equals(family.getDefaultRepresentativeUserId(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Family representative, OWNER or ADMIN can request linking.");
        }

        // P9: N-N allowed; PENDING request grants NO genealogy access until approved
        GenealogyLinkRequest lr = new GenealogyLinkRequest();
        lr.setGenealogyId(genealogyId);
        lr.setFamilyId(family.getId());
        lr.setRequestedBy(currentUser.userId());
        lr.setRelationshipLabel(req.relationshipLabel().trim());
        lr.setStatus("PENDING");
        linkRequestRepository.save(lr);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_LINK_REQUESTED", "GENEALOGY_LINK_REQUEST", lr.getId(), null, null, "SUCCESS", req.relationshipLabel());
        return new MessageResponse("Link request submitted and pending approval.");
    }

    @Transactional
    public MessageResponse approveFamilyLink(CurrentUser currentUser, Long genealogyId, Long requestId) {
        Genealogy g = genealogyRepository.findByIdForUpdate(genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        if (!Objects.equals(g.getOwnerUserId(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER can approve link requests.");
        }
        GenealogyLinkRequest lr = linkRequestRepository.findByIdAndGenealogyId(requestId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Link request not found."));
        if (!"PENDING".equals(lr.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Link request already processed.");
        }
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(lr.getFamilyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));

        Long repId = family.getDefaultRepresentativeUserId() != null ? family.getDefaultRepresentativeUserId() : lr.getRequestedBy();
        Optional<GenealogyFamily> existing = genealogyFamilyRepository.findByGenealogyIdAndFamilyId(genealogyId, family.getId());
        GenealogyFamily link;
        Instant now = Instant.now();
        if (existing.isPresent()) {
            link = existing.get();
            link.setStatus("ACTIVE");
            link.setRepresentativeUserId(repId);
            link.setRelationshipLabel(lr.getRelationshipLabel());
            link.setLinkedAt(now);
            link.setUnlinkedAt(null);
        } else {
            link = new GenealogyFamily();
            link.setGenealogyId(genealogyId);
            link.setFamilyId(family.getId());
            link.setRepresentativeUserId(repId);
            link.setRelationshipLabel(lr.getRelationshipLabel());
            link.setLinkedBy(currentUser.userId());
            link.setStatus("ACTIVE");
        }
        link = genealogyFamilyRepository.save(link);
        syncFamilyMembersIntoGenealogyLink(link, family.getId());

        lr.setStatus("APPROVED");
        lr.setReviewedBy(currentUser.userId());
        lr.setReviewedAt(now);
        linkRequestRepository.save(lr);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_FAMILY_LINKED", "GENEALOGY_FAMILY", link.getId(), null, null, "SUCCESS", lr.getRelationshipLabel());
        return new MessageResponse("Family linked to genealogy.");
    }

    @Transactional
    public MessageResponse unlinkFamily(CurrentUser currentUser, Long genealogyId, Long familyId) {
        Genealogy g = genealogyRepository.findByIdForUpdate(genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        GenealogyFamily link = genealogyFamilyRepository.findByGenealogyIdAndFamilyId(genealogyId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family link not found."));

        boolean canUnlink = Objects.equals(g.getOwnerUserId(), currentUser.userId())
            || Objects.equals(link.getRepresentativeUserId(), currentUser.userId());
        if (!canUnlink) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER or Family representative can unlink.");
        }

        // Guard: Genealogy OWNER cannot unlink their own family without transferring OWNER first
        boolean ownerInThisFamily = Objects.equals(link.getRepresentativeUserId(), g.getOwnerUserId())
            || familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, g.getOwnerUserId(), "ACTIVE").isPresent();
        if (ownerInThisFamily) {
            List<GenealogyFamily> activeLinks = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
            boolean ownerStillInAnotherFamily = activeLinks.stream()
                .filter(l -> !Objects.equals(l.getFamilyId(), familyId))
                .anyMatch(l -> Objects.equals(l.getRepresentativeUserId(), g.getOwnerUserId())
                    || familyMemberRepository.findByFamilyIdAndUserIdAndStatus(l.getFamilyId(), g.getOwnerUserId(), "ACTIVE").isPresent());
            if (!ownerStillInAnotherFamily) {
                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Please transfer Genealogy OWNER role to another member before unlinking your family."
                );
            }
        }

        Instant now = Instant.now();
        link.setStatus("UNLINKED");
        link.setUnlinkedAt(now);
        genealogyFamilyRepository.save(link);

        // P4: Mark electorate rows in any OPEN votes as DISCONNECTED (already-cast ballots remain in snapshot)
        List<GenealogyVote> openVotes = voteRepository.findAllByGenealogyIdAndStatus(genealogyId, "OPEN");
        if (!openVotes.isEmpty()) {
            List<Long> voteIds = openVotes.stream().map(GenealogyVote::getId).toList();
            List<GenealogyVoteElectorate> rows = electorateRepository.findAllByVoteIdInAndFamilyId(voteIds, familyId);
            for (GenealogyVoteElectorate row : rows) {
                row.setLinkStatus("DISCONNECTED");
                row.setDisconnectedAt(now);
            }
            electorateRepository.saveAll(rows);
            auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "DISCONNECTED", "GENEALOGY_FAMILY", link.getId(), null, null, "SUCCESS", "Family unlinked during open vote");
        }

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_FAMILY_UNLINKED", "GENEALOGY_FAMILY", link.getId(), null, null, "SUCCESS", null);
        return new MessageResponse("Family unlinked from genealogy.");
    }

    @Transactional
    public PersonItem addPerson(CurrentUser currentUser, Long genealogyId, CreatePersonRequest req) {
        requireCanEditTree(genealogyId, currentUser.userId());
        boolean living = req.living() == null || req.living();
        validatePersonFields(req.birthDate(), living ? null : req.deathDate(), req.birthOrder(), req.phone());

        GenealogyPerson p = new GenealogyPerson();
        p.setGenealogyId(genealogyId);
        p.setFullName(req.fullName().trim());
        p.setAlternateName(trimToNull(req.alternateName()));
        p.setGender(req.gender() != null && !req.gender().isBlank() ? req.gender().trim().toUpperCase() : null);
        p.setBirthOrder(req.birthOrder());
        p.setBirthDate(req.birthDate());
        p.setLunarBirthDate(trimToNull(req.lunarBirthDate()));
        p.setDeathDate(living ? null : req.deathDate());
        p.setLunarDeathDate(living ? null : trimToNull(req.lunarDeathDate()));
        p.setBirthPlace(trimToNull(req.birthPlace()));
        p.setDeathPlace(living ? null : trimToNull(req.deathPlace()));
        p.setBurialPlace(living ? null : trimToNull(req.burialPlace()));
        p.setOccupation(trimToNull(req.occupation()));
        p.setPhone(trimToNull(req.phone()));
        p.setAddress(trimToNull(req.address()));
        p.setBiography(trimToNull(req.biography()));
        p.setLiving(living);
        p.setCreatedBy(currentUser.userId());
        p = personRepository.save(p);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_PERSON_CREATED", "GENEALOGY_PERSON", p.getId(), null, null, "SUCCESS", null);
        return toPersonItem(p);
    }

    public static void validatePersonFields(LocalDate birthDate, LocalDate deathDate, Integer birthOrder, String phone) {
        LocalDate today = LocalDate.now();
        if (birthDate != null && birthDate.isAfter(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Birth date cannot be in the future.");
        }
        if (deathDate != null && deathDate.isAfter(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Death date cannot be in the future.");
        }
        if (birthDate != null && deathDate != null && deathDate.isBefore(birthDate)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Death date cannot be before birth date.");
        }
        if (birthOrder != null && (birthOrder < 1 || birthOrder > 30)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Birth order must be between 1 and 30.");
        }
        if (phone != null && !phone.isBlank() && !phone.trim().matches("^[0-9+()\\s.-]{7,20}$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid phone number format.");
        }
    }

    @Transactional
    public MessageResponse softDeleteBranchWithDescendants(CurrentUser currentUser, Long genealogyId, Long rootPersonId, String reason) {
        String role = requireMemberRole(genealogyId, currentUser.userId());
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or representative ADMIN can delete genealogy branches.");
        }
        int deletedCount = softDeleteSubtreeInternal(currentUser.userId(), genealogyId, rootPersonId, reason);
        return new MessageResponse("Moved " + deletedCount + " person(s) to trash (retained for 30 days).");
    }

    private int softDeleteSubtreeInternal(Long actorUserId, Long genealogyId, Long rootPersonId, String reason) {
        GenealogyPerson root = personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(rootPersonId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));

        List<GenealogyRelationship> allRels = relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId);
        Map<Long, List<Long>> childrenMap = new HashMap<>();
        for (GenealogyRelationship r : allRels) {
            if ("PARENT".equals(r.getRelationshipType())) {
                childrenMap.computeIfAbsent(r.getPersonId(), k -> new ArrayList<>()).add(r.getRelatedPersonId());
            }
        }

        // BFS to collect rootPersonId + all descendants
        Set<Long> subtreeIds = new LinkedHashSet<>();
        Deque<Long> queue = new ArrayDeque<>();
        queue.add(root.getId());
        subtreeIds.add(root.getId());
        while (!queue.isEmpty()) {
            Long cur = queue.poll();
            for (Long childId : childrenMap.getOrDefault(cur, List.of())) {
                if (subtreeIds.add(childId)) {
                    queue.add(childId);
                }
            }
        }

        Instant now = Instant.now();
        Instant expiresAt = now.plus(TRASH_RETENTION_DAYS, ChronoUnit.DAYS);
        List<GenealogyPerson> targets = personRepository.findAllById(subtreeIds).stream()
            .filter(p -> Objects.equals(p.getGenealogyId(), genealogyId) && p.getDeletedAt() == null)
            .toList();

        for (GenealogyPerson p : targets) {
            p.setDeletedAt(now);
            personRepository.save(p);

            GenealogyTrashItem trash = new GenealogyTrashItem();
            trash.setGenealogyId(genealogyId);
            trash.setEntityType("PERSON");
            trash.setEntityId(p.getId());
            trash.setDeletedBy(actorUserId);
            trash.setDeleteReason(trimToNull(reason) != null ? trimToNull(reason) : "DELETE_DESCENDANTS");
            trash.setDeletedAt(now);
            trash.setExpiresAt(expiresAt);
            trashRepository.save(trash);
        }

        auditService.log(actorUserId, "GENEALOGY", genealogyId, "GENEALOGY_BRANCH_DELETED", "GENEALOGY_PERSON", rootPersonId, null, String.valueOf(targets.size()), "SUCCESS", trimToNull(reason));
        return targets.size();
    }

    @Transactional
    public MessageResponse softDeletePerson(CurrentUser currentUser, Long genealogyId, Long personId, String reason) {
        String role = requireMemberRole(genealogyId, currentUser.userId());
        // P3: EDITOR has NO delete permission (including soft delete)
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or representative ADMIN can delete genealogy persons.");
        }
        GenealogyPerson p = personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(personId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));

        Instant now = Instant.now();
        p.setDeletedAt(now);
        personRepository.save(p);

        // P8: 30-day trash retention
        GenealogyTrashItem trash = new GenealogyTrashItem();
        trash.setGenealogyId(genealogyId);
        trash.setEntityType("PERSON");
        trash.setEntityId(p.getId());
        trash.setDeletedBy(currentUser.userId());
        trash.setDeleteReason(trimToNull(reason));
        trash.setDeletedAt(now);
        trash.setExpiresAt(now.plus(TRASH_RETENTION_DAYS, ChronoUnit.DAYS));
        trashRepository.save(trash);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_PERSON_DELETED", "GENEALOGY_PERSON", p.getId(), null, null, "SUCCESS", trimToNull(reason));
        return new MessageResponse("Person moved to trash (retained for 30 days).");
    }

    @Transactional(readOnly = true)
    public List<TrashItemDto> listTrash(CurrentUser currentUser, Long genealogyId) {
        String role = requireMemberRole(genealogyId, currentUser.userId());
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can view genealogy trash.");
        }
        return trashRepository
            .findAllByGenealogyIdAndRestoredAtIsNullAndPermanentlyDeletedAtIsNullOrderByDeletedAtDesc(genealogyId)
            .stream()
            .map(t -> new TrashItemDto(t.getId(), t.getEntityType(), t.getEntityId(), t.getDeleteReason(), t.getDeletedAt(), t.getExpiresAt()))
            .toList();
    }

    @Transactional
    public MessageResponse restoreTrashItem(CurrentUser currentUser, Long genealogyId, Long trashId) {
        String role = requireMemberRole(genealogyId, currentUser.userId());
        GenealogyTrashItem item = trashRepository.findByIdAndGenealogyId(trashId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trash item not found."));

        // P8: Creator, ADMIN, or OWNER within proper scope can restore
        boolean canRestore = "OWNER".equals(role) || "ADMIN".equals(role) || Objects.equals(item.getDeletedBy(), currentUser.userId());
        if (!canRestore) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to restore this item.");
        }
        Instant now = Instant.now();
        if (item.getExpiresAt() != null && item.getExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Trash retention period (30 days) has expired.");
        }
        if ("PERSON".equals(item.getEntityType()) || "BRANCH".equals(item.getEntityType())) {
            personRepository.findByIdAndGenealogyId(item.getEntityId(), genealogyId).ifPresent(p -> {
                p.setDeletedAt(null);
                personRepository.save(p);
            });
        } else if ("NOTE".equals(item.getEntityType()) && noteRepository != null) {
            noteRepository.findById(item.getEntityId()).ifPresent(n -> {
                n.setDeletedAt(null);
                noteRepository.save(n);
            });
        } else if ("CATEGORY".equals(item.getEntityType()) && categoryRepository != null) {
            categoryRepository.findById(item.getEntityId()).ifPresent(c -> {
                c.setDeletedAt(null);
                categoryRepository.save(c);
            });
        } else if ("POST".equals(item.getEntityType()) && postRepository != null) {
            postRepository.findById(item.getEntityId()).ifPresent(p -> {
                p.setDeletedAt(null);
                postRepository.save(p);
            });
        } else if ("EVENT".equals(item.getEntityType()) && eventRepository != null) {
            eventRepository.findById(item.getEntityId()).ifPresent(ev -> {
                ev.setDeletedAt(null);
                eventRepository.save(ev);
            });
        } else if ("ALBUM".equals(item.getEntityType()) && albumRepository != null) {
            albumRepository.findById(item.getEntityId()).ifPresent(a -> {
                a.setDeletedAt(null);
                albumRepository.save(a);
                if (libraryItemRepository != null) {
                    libraryItemRepository.findAll().stream()
                        .filter(li -> Objects.equals(li.getAlbumId(), a.getId()) && li.getDeletedAt() != null)
                        .forEach(li -> {
                            li.setDeletedAt(null);
                            libraryItemRepository.save(li);
                        });
                }
            });
        } else if ("LIBRARY_ITEM".equals(item.getEntityType()) && libraryItemRepository != null) {
            libraryItemRepository.findById(item.getEntityId()).ifPresent(li -> {
                li.setDeletedAt(null);
                libraryItemRepository.save(li);
            });
        }
        item.setRestoredBy(currentUser.userId());
        item.setRestoredAt(now);
        trashRepository.save(item);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_TRASH_RESTORED", item.getEntityType(), item.getEntityId(), null, null, "SUCCESS", item.getDeleteReason());
        return new MessageResponse("Item restored successfully.");
    }

    /**
     * Permanently delete an item from 30-day trash — STRICTLY Genealogy OWNER only.
     */
    @Transactional
    public MessageResponse permanentDeleteTrashItem(CurrentUser currentUser, Long genealogyId, Long trashId) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        if (!Objects.equals(g.getOwnerUserId(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the Genealogy OWNER can permanently delete items from trash.");
        }
        GenealogyTrashItem item = trashRepository.findByIdAndGenealogyId(trashId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trash item not found."));
        if (item.getRestoredAt() != null || item.getPermanentlyDeletedAt() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trash item is no longer active.");
        }
        item.setPermanentlyDeletedAt(Instant.now());
        trashRepository.save(item);
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_TRASH_PURGED", item.getEntityType(), item.getEntityId(), null, null, "SUCCESS", item.getDeleteReason());
        return new MessageResponse("Item permanently deleted.");
    }

    @Transactional
    public RelationshipItem addParentChild(CurrentUser currentUser, Long genealogyId, CreateParentChildRequest req) {
        requireCanEditTree(genealogyId, currentUser.userId());
        if (Objects.equals(req.parentPersonId(), req.childPersonId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A person cannot be their own parent.");
        }
        GenealogyPerson parent = personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(req.parentPersonId(), genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent person not found."));
        GenealogyPerson child = personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(req.childPersonId(), genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Child person not found."));

        // Birth date consistency: parent must be born strictly before child when both dates are known
        if (parent.getBirthDate() != null && child.getBirthDate() != null && !parent.getBirthDate().isBefore(child.getBirthDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Parent must be born before the child.");
        }

        // Cycle prevention & spouse conflict check
        List<GenealogyRelationship> existing = relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId);
        if (wouldCreateAncestryCycle(existing, req.parentPersonId(), req.childPersonId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This parent-child relationship would create an ancestry cycle.");
        }
        Long low = Math.min(req.parentPersonId(), req.childPersonId());
        Long high = Math.max(req.parentPersonId(), req.childPersonId());
        if (relationshipRepository.existsByGenealogyIdAndPersonIdAndRelatedPersonIdAndRelationshipTypeAndDeletedAtIsNull(
            genealogyId, low, high, "SPOUSE"
        )) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Spouses cannot also be parent and child.");
        }

        if (relationshipRepository.existsByGenealogyIdAndPersonIdAndRelatedPersonIdAndRelationshipTypeAndDeletedAtIsNull(
            genealogyId, req.parentPersonId(), req.childPersonId(), "PARENT"
        )) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This parent-child relationship already exists.");
        }

        String parentType = req.parentType() != null && !req.parentType().isBlank()
            ? req.parentType().trim().toUpperCase()
            : "BIOLOGICAL";
        if (!Set.of("BIOLOGICAL", "ADOPTED", "OUT_OF_WEDLOCK").contains(parentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid parent-child relationship type.");
        }

        // Only newly added (unlinked) members may be wired via addParentChild, except adding a 2nd co-parent who is already spouse of an existing parent
        boolean parentLinked = isPersonLinked(existing, req.parentPersonId());
        boolean childLinked = isPersonLinked(existing, req.childPersonId());
        if (parentLinked && childLinked) {
            boolean isSpouseOfExistingParent = existing.stream()
                .filter(r -> "PARENT".equals(r.getRelationshipType()) && Objects.equals(r.getRelatedPersonId(), req.childPersonId()))
                .map(GenealogyRelationship::getPersonId)
                .anyMatch(epId -> existing.stream().anyMatch(sr ->
                    "SPOUSE".equals(sr.getRelationshipType())
                        && ((Objects.equals(sr.getPersonId(), epId) && Objects.equals(sr.getRelatedPersonId(), req.parentPersonId()))
                            || (Objects.equals(sr.getRelatedPersonId(), epId) && Objects.equals(sr.getPersonId(), req.parentPersonId())))
                ));
            if (!isSpouseOfExistingParent) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ONLY_NEW_UNLINKED_MEMBER");
            }
            Map<Long, Integer> genMap = computeGenerationMap(existing);
            Integer pGen = genMap.get(req.parentPersonId());
            Integer cGen = genMap.get(req.childPersonId());
            if (pGen != null && cGen != null && pGen >= cGen) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "SAME_OR_HIGHER_GENERATION_PARENT");
            }
        }

        // Biological / natural parent cap (max 2 natural parents, no duplicate natural father/mother)
        List<Long> existingNaturalParentIds = existing.stream()
            .filter(r -> "PARENT".equals(r.getRelationshipType())
                && Objects.equals(r.getRelatedPersonId(), req.childPersonId())
                && (r.getParentType() == null || "BIOLOGICAL".equalsIgnoreCase(r.getParentType()) || "OUT_OF_WEDLOCK".equalsIgnoreCase(r.getParentType())))
            .map(GenealogyRelationship::getPersonId)
            .distinct()
            .toList();
        if ("BIOLOGICAL".equals(parentType) || "OUT_OF_WEDLOCK".equals(parentType)) {
            if (existingNaturalParentIds.size() >= 2) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A person can have at most 2 biological parents.");
            }
            if (existingNaturalParentIds.size() == 1 && parent.getGender() != null) {
                GenealogyPerson otherParent = personRepository
                    .findByIdAndGenealogyIdAndDeletedAtIsNull(existingNaturalParentIds.get(0), genealogyId)
                    .orElse(null);
                if (otherParent != null && parent.getGender().equalsIgnoreCase(otherParent.getGender())
                    && ("MALE".equalsIgnoreCase(parent.getGender()) || "FEMALE".equalsIgnoreCase(parent.getGender()))) {
                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "MALE".equalsIgnoreCase(parent.getGender())
                            ? "This person already has a biological father."
                            : "This person already has a biological mother."
                    );
                }
            }
        }

        // Exact duplicate birth order check among siblings of the same parent
        if (child.getBirthOrder() != null) {
            List<Long> siblingIds = existing.stream()
                .filter(r -> "PARENT".equals(r.getRelationshipType())
                    && Objects.equals(r.getPersonId(), req.parentPersonId())
                    && !Objects.equals(r.getRelatedPersonId(), req.childPersonId()))
                .map(GenealogyRelationship::getRelatedPersonId)
                .distinct()
                .toList();
            if (!siblingIds.isEmpty()) {
                boolean dup = personRepository.findAllById(siblingIds).stream()
                    .anyMatch(s -> s.getDeletedAt() == null && s.getMergedIntoPersonId() == null
                        && Objects.equals(s.getBirthOrder(), child.getBirthOrder()));
                if (dup) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "BIRTH_ORDER_DUPLICATE:" + child.getBirthOrder());
                }
            }
        }

        GenealogyRelationship rel = new GenealogyRelationship();
        rel.setGenealogyId(genealogyId);
        rel.setPersonId(req.parentPersonId());
        rel.setRelatedPersonId(req.childPersonId());
        rel.setRelationshipType("PARENT");
        rel.setParentType(parentType);
        rel.setCreatedBy(currentUser.userId());
        rel = relationshipRepository.save(rel);

        // Auto-link the 2 biological co-parents as spouses if not already linked (not for ADOPTED or OUT_OF_WEDLOCK)
        if ("BIOLOGICAL".equals(parentType) && existingNaturalParentIds.size() == 1) {
            Long coParentId = existingNaturalParentIds.get(0);
            Long spLow = Math.min(coParentId, req.parentPersonId());
            Long spHigh = Math.max(coParentId, req.parentPersonId());
            if (!relationshipRepository.existsByGenealogyIdAndPersonIdAndRelatedPersonIdAndRelationshipTypeAndDeletedAtIsNull(
                genealogyId, spLow, spHigh, "SPOUSE"
            )) {
                GenealogyRelationship spouseRel = new GenealogyRelationship();
                spouseRel.setGenealogyId(genealogyId);
                spouseRel.setPersonId(spLow);
                spouseRel.setRelatedPersonId(spHigh);
                spouseRel.setRelationshipType("SPOUSE");
                spouseRel.setCreatedBy(currentUser.userId());
                relationshipRepository.save(spouseRel);
            }
        }

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_RELATION_CREATED", "GENEALOGY_RELATIONSHIP", rel.getId(), null, null, "SUCCESS", "PARENT");
        return new RelationshipItem(rel.getId(), rel.getPersonId(), rel.getRelatedPersonId(), rel.getRelationshipType(), rel.getParentType());
    }

    @Transactional
    public RelationshipItem addSpouse(CurrentUser currentUser, Long genealogyId, CreateSpouseRequest req) {
        requireCanEditTree(genealogyId, currentUser.userId());
        if (Objects.equals(req.personAId(), req.personBId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A person cannot be their own spouse.");
        }
        // Canonical ID order: low < high
        Long low = Math.min(req.personAId(), req.personBId());
        Long high = Math.max(req.personAId(), req.personBId());
        personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(low, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));
        personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(high, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found."));

        // Prevent ancestor/descendant marriage & enforce unlinked-new-member + same-generation rules
        List<GenealogyRelationship> existing = relationshipRepository.findAllByGenealogyIdAndDeletedAtIsNull(genealogyId);
        if (wouldCreateAncestryCycle(existing, low, high) || wouldCreateAncestryCycle(existing, high, low)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "DIFFERENT_GENERATION_SPOUSE");
        }
        if (isPersonLinked(existing, low) && isPersonLinked(existing, high)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ONLY_NEW_UNLINKED_MEMBER");
        }

        if (relationshipRepository.existsByGenealogyIdAndPersonIdAndRelatedPersonIdAndRelationshipTypeAndDeletedAtIsNull(
            genealogyId, low, high, "SPOUSE"
        )) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Spouse relationship already exists.");
        }

        GenealogyRelationship rel = new GenealogyRelationship();
        rel.setGenealogyId(genealogyId);
        rel.setPersonId(low);
        rel.setRelatedPersonId(high);
        rel.setRelationshipType("SPOUSE");
        rel.setCreatedBy(currentUser.userId());
        rel = relationshipRepository.save(rel);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_RELATION_CREATED", "GENEALOGY_RELATIONSHIP", rel.getId(), null, null, "SUCCESS", "SPOUSE");
        return new RelationshipItem(rel.getId(), rel.getPersonId(), rel.getRelatedPersonId(), rel.getRelationshipType(), null);
    }

    @Transactional
    public List<VoteItem> listVotes(CurrentUser currentUser, Long genealogyId) {
        requireMemberRole(genealogyId, currentUser.userId());
        Instant now = Instant.now();
        List<GenealogyVote> votes = voteRepository.findAllByGenealogyIdOrderByCreatedAtDesc(genealogyId);
        for (GenealogyVote v : votes) {
            if ("OPEN".equals(v.getStatus()) && v.getEndsAt() != null && v.getEndsAt().isBefore(now)) {
                finalizeVoteAtDeadline(v, now);
            }
        }
        return votes.stream()
            .map(v -> toVoteItem(v, currentUser.userId()))
            .toList();
    }

    @Transactional
    public VoteItem openVote(CurrentUser currentUser, Long genealogyId, OpenVoteRequest req) {
        Genealogy g = genealogyRepository.findByIdForUpdate(genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        String role = requireMemberRole(genealogyId, currentUser.userId());
        if (!"OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or representative ADMIN can open a vote.");
        }
        String voteType = req.voteType().trim().toUpperCase();
        if ("DELETE_BRANCH".equals(voteType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Branch deletion does not require a vote; OWNER/ADMIN can delete branches directly.");
        }
        if (!"DELETE_GENEALOGY".equals(voteType) && !"OWNER_SUCCESSION".equals(voteType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid vote type.");
        }
        if ("DELETE_GENEALOGY".equals(voteType) && !Objects.equals(g.getCreatedBy(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the creator of this genealogy can open a vote to delete it.");
        }
        if (!VALID_DURATIONS.contains(req.durationDays())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duration must be 1, 3, or 7 days.");
        }

        // Prevent duplicate OPEN vote of the same type/target
        List<GenealogyVote> openVotes = voteRepository.findAllByGenealogyIdAndStatus(genealogyId, "OPEN");
        boolean duplicate = openVotes.stream().anyMatch(v ->
            voteType.equals(v.getVoteType()) && Objects.equals(v.getTargetBranchId(), req.targetBranchId())
        );
        if (duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An identical vote is already open.");
        }

        // P10: Capture immutable electorate snapshot at vote-opening time
        List<GenealogyFamily> activeLinks = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        if (activeLinks.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No active linked families to vote.");
        }

        // Build electorate voter list:
        // - DELETE_GENEALOGY with 1 linked family: Father + Mother + Genealogy Creator (deduplicated)
        // - >1 linked family (or OWNER_SUCCESSION): 1 representative/admin per linked family
        List<GenealogyVoteElectorate> electorates = new ArrayList<>();
        if ("DELETE_GENEALOGY".equals(voteType) && activeLinks.size() == 1) {
            GenealogyFamily onlyLink = activeLinks.get(0);
            Set<Long> voterUserIds = new LinkedHashSet<>();
            voterUserIds.add(g.getCreatedBy());
            List<FamilyMember> famMembers = familyMemberRepository
                .findAllByFamilyIdAndStatusOrderByJoinedAtAsc(onlyLink.getFamilyId(), "ACTIVE");
            for (FamilyMember fm : famMembers) {
                if ("FATHER".equals(fm.getFamilyTitle()) || "MOTHER".equals(fm.getFamilyTitle())) {
                    voterUserIds.add(fm.getUserId());
                }
            }
            for (Long voterId : voterUserIds) {
                GenealogyVoteElectorate e = new GenealogyVoteElectorate();
                e.setGenealogyFamilyId(onlyLink.getId());
                e.setFamilyId(onlyLink.getFamilyId());
                e.setRepresentativeUserId(voterId);
                e.setLinkStatus("ACTIVE");
                electorates.add(e);
            }
        } else {
            for (GenealogyFamily link : activeLinks) {
                GenealogyVoteElectorate e = new GenealogyVoteElectorate();
                e.setGenealogyFamilyId(link.getId());
                e.setFamilyId(link.getFamilyId());
                e.setRepresentativeUserId(link.getRepresentativeUserId());
                e.setLinkStatus("ACTIVE");
                electorates.add(e);
            }
        }

        int totalSnapshot = electorates.size();
        int requiredParticipation = "DELETE_GENEALOGY".equals(voteType)
            ? totalSnapshot
            : (int) Math.ceil((2.0 * totalSnapshot) / 3.0);

        Instant now = Instant.now();
        GenealogyVote vote = new GenealogyVote();
        vote.setGenealogyId(g.getId());
        vote.setVoteType(voteType);
        vote.setTargetBranchId(req.targetBranchId());
        vote.setOpenedBy(currentUser.userId());
        vote.setDurationDays(req.durationDays());
        vote.setStartsAt(now);
        vote.setEndsAt(now.plus(req.durationDays(), ChronoUnit.DAYS));
        vote.setStatus("OPEN");
        vote.setAutoFinalized(true); // P6
        vote.setTotalFamiliesSnapshot(totalSnapshot);
        vote.setRequiredParticipation(requiredParticipation);
        vote.setYesCount(0);
        vote.setNoCount(0);
        vote = voteRepository.save(vote);

        Long voteId = vote.getId();
        for (GenealogyVoteElectorate e : electorates) {
            e.setVoteId(voteId);
        }
        electorateRepository.saveAll(electorates);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_VOTE_OPENED", "GENEALOGY_VOTE", vote.getId(), null, null, "SUCCESS", voteType);
        if (notificationService != null) {
            String gName = genealogyRepository.findById(genealogyId).map(Genealogy::getName).orElse("Gia phả");
            for (GenealogyVoteElectorate e : electorates) {
                notificationService.create(
                    e.getRepresentativeUserId(),
                    "GENEALOGY_VOTE_OPENED",
                    "Cuộc biểu quyết gia phả mới cần bỏ phiếu",
                    "Gia phả \"" + gName + "\" vừa mở cuộc biểu quyết (" + voteTypeLabel(vote.getVoteType()) + "). Vui lòng xem và bỏ phiếu trước hạn.",
                    "GENEALOGY",
                    genealogyId
                );
            }
        }
        return toVoteItem(vote, currentUser.userId());
    }

    @Transactional
    public VoteItem castBallot(CurrentUser currentUser, Long genealogyId, Long voteId, CastBallotRequest req) {
        GenealogyVote vote = voteRepository.findByIdAndGenealogyIdForUpdate(voteId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Vote not found."));

        Instant now = Instant.now();
        if (!"OPEN".equals(vote.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vote is already closed.");
        }
        if (vote.getEndsAt().isBefore(now)) {
            finalizeVoteAtDeadline(vote, now);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vote deadline has passed.");
        }

        String choice = req.choice().trim().toUpperCase();
        if (!"YES".equals(choice) && !"NO".equals(choice)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choice must be YES or NO.");
        }

        // Only an ACTIVE representative in the frozen snapshot may vote; OWNER has no extra ballot.
        // Support a user who represents more than 1 linked family without NonUniqueResultException.
        List<GenealogyVoteElectorate> eligibleRows = electorateRepository
            .findAllByVoteIdAndRepresentativeUserIdAndLinkStatus(voteId, currentUser.userId(), "ACTIVE");
        if (eligibleRows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not an eligible active Family representative in this vote snapshot.");
        }
        GenealogyVoteElectorate electorate = eligibleRows.stream()
            .filter(e -> !ballotRepository.existsByVoteIdAndFamilyIdAndRepresentativeUserId(voteId, e.getFamilyId(), currentUser.userId()))
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "You have already cast your ballot."));

        GenealogyVoteBallot ballot = new GenealogyVoteBallot();
        ballot.setVoteId(voteId);
        ballot.setFamilyId(electorate.getFamilyId());
        ballot.setRepresentativeUserId(currentUser.userId());
        ballot.setChoice(choice);
        ballot.setReason(trimToNull(req.reason()));
        ballot.setVotedAt(now);
        ballotRepository.save(ballot);

        if ("YES".equals(choice)) {
            vote.setYesCount(vote.getYesCount() + 1);
        } else {
            vote.setNoCount(vote.getNoCount() + 1);
        }

        // P5 & P6: Early close ONLY when result is irreversible (>50% or 100% of total snapshot) + auto-finalize
        String prevStatus = vote.getStatus();
        evaluateEarlyClose(vote, now);
        vote = voteRepository.save(vote);
        if ("OPEN".equals(prevStatus) && !"OPEN".equals(vote.getStatus())) {
            if ("PASSED".equals(vote.getStatus())) {
                executePassedVote(vote, currentUser.userId(), now);
            }
            notifyVoteClosed(vote);
        }

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_VOTE_CAST", "GENEALOGY_VOTE", voteId, null, null, "SUCCESS", choice);
        return toVoteItem(vote, currentUser.userId());
    }

    private void evaluateEarlyClose(GenealogyVote vote, Instant now) {
        int total = vote.getTotalFamiliesSnapshot();
        int yes = vote.getYesCount();
        int no = vote.getNoCount();

        if ("DELETE_GENEALOGY".equals(vote.getVoteType())) {
            if (no >= 1) {
                vote.setStatus("REJECTED");
                vote.setClosedEarly(true);
                vote.setCloseReason("EARLY_IRREVERSIBLE_REJECT");
                vote.setResultAt(now);
            } else if (yes >= total) {
                vote.setStatus("PASSED");
                vote.setClosedEarly(true);
                vote.setCloseReason("EARLY_UNANIMOUS");
                vote.setResultAt(now);
            }
            return;
        }

        // DELETE_BRANCH / OWNER_SUCCESSION: irreversible pass requires yes > total/2 AND total ballots >= requiredParticipation (or yes >= requiredParticipation)
        int majority = (total / 2) + 1;
        if (yes >= majority && (yes + no) >= vote.getRequiredParticipation()) {
            vote.setStatus("PASSED");
            vote.setClosedEarly(true);
            vote.setCloseReason("EARLY_IRREVERSIBLE_PASS");
            vote.setResultAt(now);
        } else if (no >= majority) {
            vote.setStatus("REJECTED");
            vote.setClosedEarly(true);
            vote.setCloseReason("EARLY_IRREVERSIBLE_REJECT");
            vote.setResultAt(now);
        }
    }

    private void finalizeVoteAtDeadline(GenealogyVote vote, Instant now) {
        int total = vote.getTotalFamiliesSnapshot();
        int participated = vote.getYesCount() + vote.getNoCount();
        boolean passed = "DELETE_GENEALOGY".equals(vote.getVoteType())
            ? vote.getYesCount() == total
            : (participated >= vote.getRequiredParticipation() && vote.getYesCount() > vote.getNoCount());
        vote.setStatus(passed ? "PASSED" : (participated < vote.getRequiredParticipation() ? "EXPIRED" : "REJECTED"));
        vote.setClosedEarly(false);
        vote.setCloseReason("DEADLINE");
        vote.setResultAt(now);
        voteRepository.save(vote);
        if ("PASSED".equals(vote.getStatus())) {
            executePassedVote(vote, vote.getOpenedBy(), now);
        }
        notifyVoteClosed(vote);
    }

    private void executePassedVote(GenealogyVote vote, Long actorUserId, Instant now) {
        if ("DELETE_BRANCH".equals(vote.getVoteType()) && vote.getTargetBranchId() != null) {
            personRepository.findByIdAndGenealogyIdAndDeletedAtIsNull(vote.getTargetBranchId(), vote.getGenealogyId())
                .ifPresent(p -> softDeleteSubtreeInternal(actorUserId, vote.getGenealogyId(), p.getId(), "VOTE_PASSED #" + vote.getId()));
        } else if ("DELETE_GENEALOGY".equals(vote.getVoteType())) {
            genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(vote.getGenealogyId(), "ACTIVE").ifPresent(g -> {
                g.setStatus("DISBANDED");
                g.setDeletedAt(now);
                genealogyRepository.save(g);
                auditService.log(actorUserId, "GENEALOGY", g.getId(), "GENEALOGY_DISBANDED", "GENEALOGY", g.getId(), null, null, "SUCCESS", "VOTE_PASSED #" + vote.getId());
            });
        }
    }

    private void notifyVoteClosed(GenealogyVote vote) {
        if (notificationService == null) return;
        String gName = genealogyRepository.findById(vote.getGenealogyId()).map(Genealogy::getName).orElse("Gia phả");
        String resultLabel = switch (vote.getStatus()) {
            case "PASSED" -> "ĐÃ ĐƯỢC THÔNG QUA";
            case "REJECTED" -> "KHÔNG ĐƯỢC THÔNG QUA";
            default -> "ĐÃ HẾT HẠN";
        };
        List<GenealogyVoteElectorate> electorates = electorateRepository.findAllByVoteId(vote.getId());
        for (GenealogyVoteElectorate e : electorates) {
            notificationService.create(
                e.getRepresentativeUserId(),
                "GENEALOGY_VOTE_CLOSED",
                "Kết quả biểu quyết gia phả: " + resultLabel,
                "Cuộc biểu quyết \"" + voteTypeLabel(vote.getVoteType()) + "\" tại gia phả \"" + gName + "\" đã đóng (" + vote.getYesCount() + " đồng ý / " + vote.getNoCount() + " không đồng ý).",
                "GENEALOGY",
                vote.getGenealogyId()
            );
        }
    }

    private String voteTypeLabel(String voteType) {
        if ("DELETE_GENEALOGY".equals(voteType)) return "Xóa gia phả";
        if ("DELETE_BRANCH".equals(voteType)) return "Xóa nhánh gia phả";
        if ("OWNER_SUCCESSION".equals(voteType)) return "Chuyển giao quyền Chủ gia phả";
        return voteType != null ? voteType : "Biểu quyết gia phả";
    }

    private boolean isPersonLinked(List<GenealogyRelationship> existing, Long personId) {
        return existing.stream().anyMatch(r ->
            Objects.equals(r.getPersonId(), personId) || Objects.equals(r.getRelatedPersonId(), personId)
        );
    }

    private Map<Long, Integer> computeGenerationMap(List<GenealogyRelationship> existing) {
        Map<Long, List<Long>> parentsOf = new HashMap<>();
        Set<Long> allIds = new HashSet<>();
        for (GenealogyRelationship r : existing) {
            allIds.add(r.getPersonId());
            allIds.add(r.getRelatedPersonId());
            if ("PARENT".equals(r.getRelationshipType())) {
                parentsOf.computeIfAbsent(r.getRelatedPersonId(), k -> new ArrayList<>()).add(r.getPersonId());
            }
        }
        Map<Long, Integer> genMap = new HashMap<>();
        for (Long id : allIds) {
            computeGenRecursive(id, parentsOf, genMap, new HashSet<>());
        }
        return genMap;
    }

    private int computeGenRecursive(Long id, Map<Long, List<Long>> parentsOf, Map<Long, Integer> genMap, Set<Long> visiting) {
        if (genMap.containsKey(id)) return genMap.get(id);
        if (!visiting.add(id)) return 1;
        List<Long> ps = parentsOf.getOrDefault(id, List.of());
        int g = 1;
        for (Long p : ps) {
            g = Math.max(g, computeGenRecursive(p, parentsOf, genMap, visiting) + 1);
        }
        visiting.remove(id);
        genMap.put(id, g);
        return g;
    }

    boolean wouldCreateAncestryCycle(List<GenealogyRelationship> existing, Long parentId, Long childId) {
        // Build child -> parents adjacency map; if walking up from parentId reaches childId, adding parentId -> childId forms a cycle
        Map<Long, List<Long>> parentsOf = new HashMap<>();
        for (GenealogyRelationship r : existing) {
            if ("PARENT".equals(r.getRelationshipType())) {
                parentsOf.computeIfAbsent(r.getRelatedPersonId(), k -> new ArrayList<>()).add(r.getPersonId());
            }
        }
        Set<Long> visited = new HashSet<>();
        Queue<Long> queue = new ArrayDeque<>();
        queue.add(parentId);
        visited.add(parentId);
        while (!queue.isEmpty()) {
            Long curr = queue.poll();
            for (Long p : parentsOf.getOrDefault(curr, List.of())) {
                if (Objects.equals(p, childId)) {
                    return true;
                }
                if (visited.add(p)) {
                    queue.add(p);
                }
            }
        }
        return false;
    }

    private void syncFamilyMembersIntoGenealogyLink(GenealogyFamily link, Long familyId) {
        List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        Map<Long, User> users = userRepository.findAllById(members.stream().map(FamilyMember::getUserId).toList())
            .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        Instant now = Instant.now();

        for (FamilyMember fm : members) {
            String role;
            if (Objects.equals(fm.getUserId(), link.getRepresentativeUserId())) {
                role = "ADMIN";
            } else {
                User u = users.get(fm.getUserId());
                int age = (u != null && u.getDateOfBirth() != null)
                    ? Period.between(u.getDateOfBirth(), todayUtc).getYears()
                    : 0;
                role = age >= 18 ? "EDITOR" : "VIEWER";
            }
            GenealogyFamilyMember gfm = genealogyMemberRepository
                .findByGenealogyFamilyIdAndUserId(link.getId(), fm.getUserId())
                .orElseGet(GenealogyFamilyMember::new);
            gfm.setGenealogyFamilyId(link.getId());
            gfm.setUserId(fm.getUserId());
            gfm.setRole(role);
            gfm.setStatus("ACTIVE");
            gfm.setAssignedAt(now);
            gfm.setRevokedAt(null);
            genealogyMemberRepository.save(gfm);
        }
    }

    private String requireMemberRole(Long genealogyId, Long userId) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        List<GenealogyFamily> activeLinks = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        String role = resolveEffectiveRole(g, activeLinks, userId);
        if (role == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this genealogy.");
        }
        return role;
    }

    private void requireCanEditTree(Long genealogyId, Long userId) {
        String role = requireMemberRole(genealogyId, userId);
        if ("VIEWER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers (under 18) have read-only access to the genealogy.");
        }
    }

    private String resolveEffectiveRole(Genealogy g, List<GenealogyFamily> activeLinks, Long userId) {
        if (Objects.equals(g.getOwnerUserId(), userId)) return "OWNER";
        if (activeLinks.isEmpty()) return null;
        if (activeLinks.stream().anyMatch(l -> Objects.equals(l.getRepresentativeUserId(), userId))) return "ADMIN";
        List<Long> linkIds = activeLinks.stream().map(GenealogyFamily::getId).toList();
        List<GenealogyFamilyMember> memberships = genealogyMemberRepository
            .findAllByGenealogyFamilyIdInAndUserIdAndStatus(linkIds, userId, "ACTIVE");
        if (memberships.isEmpty()) return null;
        if (memberships.stream().anyMatch(m -> "ADMIN".equals(m.getRole()))) return "ADMIN";
        if (memberships.stream().anyMatch(m -> "EDITOR".equals(m.getRole()))) return "EDITOR";
        return "VIEWER";
    }

    private PersonItem toPersonItem(GenealogyPerson p) {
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

    private VoteItem toVoteItem(GenealogyVote v, Long viewerUserId) {
        String targetPersonName = v.getTargetBranchId() == null ? null
            : personRepository.findById(v.getTargetBranchId()).map(GenealogyPerson::getFullName).orElse(null);
        List<GenealogyVoteElectorate> myElectorates = viewerUserId == null ? List.of()
            : electorateRepository.findAllByVoteIdAndRepresentativeUserIdAndLinkStatus(v.getId(), viewerUserId, "ACTIVE");
        boolean hasVoted = !myElectorates.isEmpty() && myElectorates.stream()
            .allMatch(e -> ballotRepository.existsByVoteIdAndFamilyIdAndRepresentativeUserId(v.getId(), e.getFamilyId(), viewerUserId));
        boolean canVote = "OPEN".equals(v.getStatus()) && !myElectorates.isEmpty() && !hasVoted;
        return new VoteItem(
            v.getId(), v.getVoteType(), v.getTargetBranchId(), targetPersonName, v.getStatus(),
            v.isClosedEarly(), v.getCloseReason(), v.isAutoFinalized(),
            v.getTotalFamiliesSnapshot(), v.getRequiredParticipation(),
            v.getYesCount(), v.getNoCount(), canVote, hasVoted,
            v.getStartsAt(), v.getEndsAt(), v.getResultAt()
        );
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }
}
