package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.auth.service.JwtTokenService;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.entity.GenealogyInvitation;
import com.hometogether.genealogy.entity.GenealogyInviteLink;
import com.hometogether.genealogy.entity.GenealogyLinkRequest;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyInvitationRepository;
import com.hometogether.genealogy.repository.GenealogyInviteLinkRepository;
import com.hometogether.genealogy.repository.GenealogyLinkRequestRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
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

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GenealogyInviteLinkService {

    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    public record CreateInviteCodeRequest(
        Integer expiresInDays,
        Integer maxUses,
        @Size(max = 100) String defaultRelationshipLabel
    ) {}

    public record GenealogyInviteLinkItem(
        Long id,
        String code,
        String defaultRelationshipLabel,
        Integer maxUses,
        int usedCount,
        Instant expiresAt,
        Instant createdAt
    ) {}

    public record InviteCodePreview(
        String code,
        String genealogyName,
        String description,
        String defaultRelationshipLabel,
        long linkedFamilyCount
    ) {}

    public record JoinByCodeRequest(
        @NotNull Long familyId,
        @NotBlank @Size(max = 100) String relationshipLabel
    ) {}

    public record InviteFamilyRequest(
        @NotBlank @Size(max = 150) String targetIdentifier,
        @Size(max = 100) String relationshipLabel
    ) {}

    public record GenealogyInvitationItem(
        Long id,
        Long genealogyId,
        String genealogyName,
        Long familyId,
        String familyName,
        String invitedByName,
        String relationshipLabel,
        String status,
        Instant expiresAt,
        Instant createdAt
    ) {}

    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final GenealogyInviteLinkRepository inviteLinkRepository;
    private final GenealogyLinkRequestRepository linkRequestRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final JwtTokenService jwtTokenService;
    private final AuditService auditService;

    @Autowired(required = false)
    private GenealogyInvitationRepository invitationRepository;
    @Autowired(required = false)
    private UserRepository userRepository;
    @Autowired(required = false)
    private NotificationService notificationService;
    @Autowired(required = false)
    private GenealogyFamilyMemberRepository genealogyMemberRepository;

    public GenealogyInviteLinkService(
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        GenealogyInviteLinkRepository inviteLinkRepository,
        GenealogyLinkRequestRepository linkRequestRepository,
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        JwtTokenService jwtTokenService,
        AuditService auditService
    ) {
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.inviteLinkRepository = inviteLinkRepository;
        this.linkRequestRepository = linkRequestRepository;
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.jwtTokenService = jwtTokenService;
        this.auditService = auditService;
    }

    @Transactional
    public GenealogyInviteLinkItem createInviteCode(CurrentUser currentUser, Long genealogyId, CreateInviteCodeRequest req) {
        requireAdminOrOwner(currentUser.userId(), genealogyId);
        int days = (req != null && req.expiresInDays() != null) ? Math.min(Math.max(1, req.expiresInDays()), 90) : 7;
        Integer maxUses = (req != null && req.maxUses() != null && req.maxUses() > 0) ? req.maxUses() : null;
        String defaultLabel = (req != null && req.defaultRelationshipLabel() != null && !req.defaultRelationshipLabel().isBlank())
            ? req.defaultRelationshipLabel().trim()
            : "OTHER";

        String code = generateCode();
        Instant expiresAt = Instant.now().plus(days, ChronoUnit.DAYS);

        GenealogyInviteLink link = new GenealogyInviteLink();
        link.setGenealogyId(genealogyId);
        link.setCreatedBy(currentUser.userId());
        link.setCode(code);
        link.setTokenHash(jwtTokenService.sha256Hex(code));
        link.setDefaultRelationshipLabel(defaultLabel);
        link.setMaxUses(maxUses);
        link.setUsedCount(0);
        link.setExpiresAt(expiresAt);
        link = inviteLinkRepository.save(link);

        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_INVITE_CODE_CREATED", "GENEALOGY_INVITE_LINK", link.getId(), null, null, "SUCCESS", code);
        return toItem(link);
    }

    @Transactional(readOnly = true)
    public List<GenealogyInviteLinkItem> listInviteCodes(CurrentUser currentUser, Long genealogyId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId);
        Instant now = Instant.now();
        return inviteLinkRepository.findAllByGenealogyIdAndRevokedAtIsNullOrderByCreatedAtDescIdDesc(genealogyId).stream()
            .filter(l -> l.getExpiresAt().isAfter(now))
            .map(this::toItem)
            .toList();
    }

    @Transactional
    public MessageResponse revokeInviteCode(CurrentUser currentUser, Long genealogyId, Long linkId) {
        requireAdminOrOwner(currentUser.userId(), genealogyId);
        GenealogyInviteLink link = inviteLinkRepository.findByIdAndGenealogyId(linkId, genealogyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite code not found."));
        if (link.getRevokedAt() == null) {
            link.setRevokedAt(Instant.now());
            link.setRevokedBy(currentUser.userId());
            inviteLinkRepository.save(link);
        }
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_INVITE_CODE_REVOKED", "GENEALOGY_INVITE_LINK", linkId, null, null, "SUCCESS", link.getCode());
        return new MessageResponse("Invite code revoked.");
    }

    @Transactional(readOnly = true)
    public InviteCodePreview previewByCode(String rawCode) {
        GenealogyInviteLink link = resolveValidLink(rawCode);
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(link.getGenealogyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        long linkedCount = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(g.getId(), "ACTIVE").size();
        return new InviteCodePreview(link.getCode(), g.getName(), g.getDescription(), link.getDefaultRelationshipLabel(), linkedCount);
    }

    @Transactional
    public MessageResponse requestLinkByCode(CurrentUser currentUser, String rawCode, JoinByCodeRequest req) {
        GenealogyInviteLink link = resolveValidLink(rawCode);
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(link.getGenealogyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(req.familyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember fm = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(family.getId(), currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
        if (!fm.isOwner() && !fm.hasAdminPrivilege() && !Objects.equals(family.getDefaultRepresentativeUserId(), currentUser.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Family representative, OWNER or ADMIN can request linking.");
        }

        boolean alreadyLinked = genealogyFamilyRepository.findByGenealogyIdAndFamilyId(g.getId(), family.getId())
            .map(l -> "ACTIVE".equals(l.getStatus())).orElse(false);
        if (alreadyLinked) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This family is already linked to this genealogy.");
        }

        link.setUsedCount(link.getUsedCount() + 1);
        inviteLinkRepository.save(link);

        GenealogyLinkRequest lr = new GenealogyLinkRequest();
        lr.setGenealogyId(g.getId());
        lr.setFamilyId(family.getId());
        lr.setRequestedBy(currentUser.userId());
        lr.setRelationshipLabel(req.relationshipLabel().trim());
        lr.setStatus("PENDING");
        linkRequestRepository.save(lr);

        auditService.log(currentUser.userId(), "GENEALOGY", g.getId(), "GENEALOGY_LINK_REQUESTED", "GENEALOGY_LINK_REQUEST", lr.getId(), null, null, "SUCCESS", req.relationshipLabel());
        return new MessageResponse("Link request submitted and pending approval.");
    }

    // ==================== DIRECT GENEALOGY INVITATIONS (Family OWNER / ADMIN only) ====================

    @Transactional
    public MessageResponse inviteFamily(CurrentUser currentUser, Long genealogyId, InviteFamilyRequest req) {
        requireAdminOrOwner(currentUser.userId(), genealogyId);
        if (invitationRepository == null || userRepository == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Genealogy invitations unavailable.");
        }
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));

        String raw = req.targetIdentifier().trim();
        String cleanUsername = raw.startsWith("@") ? raw.substring(1).toLowerCase() : raw.toLowerCase();
        User targetUser = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(raw.toLowerCase())
            .or(() -> userRepository.findByUsernameIgnoreCaseAndDeletedAtIsNull(cleanUsername))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found by email or username."));

        // Find a family where targetUser is OWNER or ADMIN
        List<FamilyMember> memberships = familyMemberRepository.findAllByUserIdAndStatus(targetUser.getId(), "ACTIVE");
        Family targetFamily = memberships.stream()
            .filter(m -> m.isOwner() || m.hasAdminPrivilege())
            .map(m -> familyRepository.findByIdAndStatusAndDeletedAtIsNull(m.getFamilyId(), "ACTIVE").orElse(null))
            .filter(Objects::nonNull)
            .filter(f -> genealogyFamilyRepository.findByGenealogyIdAndFamilyIdAndStatus(genealogyId, f.getId(), "ACTIVE").isEmpty())
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No eligible unlinked family found where this user is OWNER or ADMIN."));

        if (invitationRepository.existsByGenealogyIdAndFamilyIdAndStatus(genealogyId, targetFamily.getId(), "PENDING")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An active invitation already exists for this family.");
        }

        String label = (req.relationshipLabel() != null && !req.relationshipLabel().isBlank())
            ? req.relationshipLabel().trim()
            : "Chi nhánh";
        GenealogyInvitation inv = new GenealogyInvitation();
        inv.setGenealogyId(genealogyId);
        inv.setFamilyId(targetFamily.getId());
        inv.setInvitedBy(currentUser.userId());
        inv.setInvitedRepresentativeId(targetFamily.getDefaultRepresentativeUserId() != null ? targetFamily.getDefaultRepresentativeUserId() : targetUser.getId());
        inv.setRelationshipLabel(label);
        inv.setStatus("PENDING");
        inv.setExpiresAt(Instant.now().plus(7, ChronoUnit.DAYS));
        inv = invitationRepository.save(inv);

        if (notificationService != null) {
            notificationService.create(
                inv.getInvitedRepresentativeId(),
                "GENEALOGY_INVITATION",
                "Lời mời tham gia gia phả",
                "Gia đình \"" + targetFamily.getName() + "\" được mời tham gia gia phả \"" + g.getName() + "\".",
                "GENEALOGY",
                genealogyId
            );
        }
        auditService.log(currentUser.userId(), "GENEALOGY", genealogyId, "GENEALOGY_INVITATION_SENT", "GENEALOGY_INVITATION", inv.getId(), null, null, "SUCCESS", targetFamily.getName());
        return new MessageResponse("Genealogy invitation sent to " + targetFamily.getName() + ".");
    }

    @Transactional(readOnly = true)
    public List<GenealogyInvitationItem> listMyPendingInvitations(CurrentUser currentUser) {
        if (invitationRepository == null) return List.of();
        List<Long> manageableFamilyIds = familyMemberRepository.findAllByUserIdAndStatus(currentUser.userId(), "ACTIVE").stream()
            .filter(m -> m.isOwner() || m.hasAdminPrivilege())
            .map(FamilyMember::getFamilyId)
            .distinct()
            .toList();
        if (manageableFamilyIds.isEmpty()) return List.of();

        Instant now = Instant.now();
        List<GenealogyInvitation> pending = invitationRepository
            .findAllByFamilyIdInAndStatusOrderByCreatedAtDesc(manageableFamilyIds, "PENDING").stream()
            .filter(i -> i.getExpiresAt().isAfter(now))
            .toList();
        if (pending.isEmpty()) return List.of();

        Map<Long, Genealogy> gens = genealogyRepository.findAllById(
            pending.stream().map(GenealogyInvitation::getGenealogyId).distinct().toList()
        ).stream().collect(Collectors.toMap(Genealogy::getId, Function.identity()));
        Map<Long, Family> fams = familyRepository.findAllById(manageableFamilyIds).stream()
            .collect(Collectors.toMap(Family::getId, Function.identity()));
        Map<Long, String> inviterNames = userRepository == null ? Map.of() : userRepository.findAllById(
            pending.stream().map(GenealogyInvitation::getInvitedBy).distinct().toList()
        ).stream().collect(Collectors.toMap(User::getId, User::getFullName));

        return pending.stream()
            .map(i -> new GenealogyInvitationItem(
                i.getId(),
                i.getGenealogyId(),
                gens.containsKey(i.getGenealogyId()) ? gens.get(i.getGenealogyId()).getName() : "Genealogy",
                i.getFamilyId(),
                fams.containsKey(i.getFamilyId()) ? fams.get(i.getFamilyId()).getName() : "Family",
                inviterNames.getOrDefault(i.getInvitedBy(), "Member"),
                i.getRelationshipLabel(),
                i.getStatus(),
                i.getExpiresAt(),
                i.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public MessageResponse acceptInvitation(CurrentUser currentUser, Long invitationId) {
        if (invitationRepository == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found.");
        GenealogyInvitation inv = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
        if (!"PENDING".equals(inv.getStatus()) || inv.getExpiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.GONE, "Invitation is no longer active.");
        }
        FamilyMember me = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(inv.getFamilyId(), currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Family OWNER or ADMIN can accept genealogy invitations.");
        }
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(inv.getFamilyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));

        Long repId = family.getDefaultRepresentativeUserId() != null ? family.getDefaultRepresentativeUserId() : currentUser.userId();
        Instant now = Instant.now();
        Optional<GenealogyFamily> existing = genealogyFamilyRepository.findByGenealogyIdAndFamilyId(inv.getGenealogyId(), family.getId());
        GenealogyFamily link = existing.orElseGet(GenealogyFamily::new);
        link.setGenealogyId(inv.getGenealogyId());
        link.setFamilyId(family.getId());
        link.setRepresentativeUserId(repId);
        link.setRelationshipLabel(inv.getRelationshipLabel());
        if (link.getLinkedBy() == null) link.setLinkedBy(currentUser.userId());
        link.setStatus("ACTIVE");
        link.setLinkedAt(now);
        link.setUnlinkedAt(null);
        link = genealogyFamilyRepository.save(link);

        // Sync active family members into genealogy_family_members
        if (genealogyMemberRepository != null && userRepository != null) {
            List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(family.getId(), "ACTIVE");
            Map<Long, User> users = userRepository.findAllById(members.stream().map(FamilyMember::getUserId).toList()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
            for (FamilyMember fm : members) {
                User u = users.get(fm.getUserId());
                String role = Objects.equals(repId, fm.getUserId()) ? "ADMIN" : resolveAgeRole(u);
                GenealogyFamilyMember gfm = genealogyMemberRepository
                    .findByGenealogyFamilyIdAndUserId(link.getId(), fm.getUserId())
                    .orElseGet(GenealogyFamilyMember::new);
                gfm.setGenealogyFamilyId(link.getId());
                gfm.setUserId(fm.getUserId());
                gfm.setRole(role);
                gfm.setStatus("ACTIVE");
                genealogyMemberRepository.save(gfm);
            }
        }

        inv.setStatus("ACCEPTED");
        inv.setRespondedAt(now);
        invitationRepository.save(inv);
        auditService.log(currentUser.userId(), "GENEALOGY", inv.getGenealogyId(), "GENEALOGY_FAMILY_LINKED", "GENEALOGY_FAMILY", link.getId(), null, null, "SUCCESS", family.getName());
        return new MessageResponse("Invitation accepted. Family linked to genealogy.");
    }

    @Transactional
    public MessageResponse rejectInvitation(CurrentUser currentUser, Long invitationId) {
        if (invitationRepository == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found.");
        GenealogyInvitation inv = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
        FamilyMember me = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(inv.getFamilyId(), currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Family OWNER or ADMIN can decline genealogy invitations.");
        }
        if ("PENDING".equals(inv.getStatus())) {
            inv.setStatus("REJECTED");
            inv.setRespondedAt(Instant.now());
            invitationRepository.save(inv);
        }
        return new MessageResponse("Genealogy invitation declined.");
    }

    private String resolveAgeRole(User u) {
        if (u == null || u.getDateOfBirth() == null) return "EDITOR";
        int age = Period.between(u.getDateOfBirth(), LocalDate.now()).getYears();
        return age >= 18 ? "EDITOR" : "VIEWER";
    }

    private GenealogyInviteLink resolveValidLink(String rawCode) {
        if (rawCode == null || rawCode.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invite code is required.");
        }
        String clean = rawCode.trim().toUpperCase();
        GenealogyInviteLink link = inviteLinkRepository.findByCodeIgnoreCaseAndRevokedAtIsNull(clean)
            .or(() -> inviteLinkRepository.findByTokenHashAndRevokedAtIsNull(jwtTokenService.sha256Hex(rawCode.trim())))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invalid or revoked genealogy invite code."));
        if (link.getExpiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.GONE, "This genealogy invite code has expired.");
        }
        if (link.getMaxUses() != null && link.getUsedCount() >= link.getMaxUses()) {
            throw new ResponseStatusException(HttpStatus.GONE, "This genealogy invite code has reached its usage limit.");
        }
        return link;
    }

    private void requireAdminOrOwner(Long userId, Long genealogyId) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        if (Objects.equals(g.getOwnerUserId(), userId)) return;
        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        boolean isRep = links.stream().anyMatch(l -> Objects.equals(l.getRepresentativeUserId(), userId));
        if (isRep) return;
        boolean isMemberAdmin = genealogyMemberRepository != null
            && genealogyMemberRepository.findAllByUserIdAndStatus(userId, "ACTIVE").stream()
                .anyMatch(m -> "ADMIN".equals(m.getRole())
                    && links.stream().anyMatch(l -> Objects.equals(l.getId(), m.getGenealogyFamilyId())));
        if (!isMemberAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Genealogy OWNER or representative ADMIN can manage invite codes.");
        }
    }

    private String generateCode() {
        StringBuilder sb = new StringBuilder("GP-");
        for (int i = 0; i < 8; i++) {
            sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    private GenealogyInviteLinkItem toItem(GenealogyInviteLink l) {
        return new GenealogyInviteLinkItem(
            l.getId(), l.getCode(), l.getDefaultRelationshipLabel(),
            l.getMaxUses(), l.getUsedCount(), l.getExpiresAt(), l.getCreatedAt()
        );
    }
}
