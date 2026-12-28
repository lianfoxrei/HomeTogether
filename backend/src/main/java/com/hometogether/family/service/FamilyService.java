package com.hometogether.family.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.auth.service.JwtTokenService;
import com.hometogether.family.dto.FamilyDtos.*;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyInvitation;
import com.hometogether.family.entity.FamilyInviteLink;
import com.hometogether.family.entity.FamilyJoinRequest;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.entity.FamilyRoleHistory;
import com.hometogether.family.repository.FamilyInvitationRepository;
import com.hometogether.family.repository.FamilyInviteLinkRepository;
import com.hometogether.family.repository.FamilyJoinRequestRepository;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.family.repository.FamilyRoleHistoryRepository;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.notification.service.NotificationEmailService;
import com.hometogether.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class FamilyService {

    private static final int INVITATION_EXPIRY_DAYS = 7;

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FamilyInvitationRepository invitationRepository;
    private final FamilyInviteLinkRepository inviteLinkRepository;
    private final FamilyJoinRequestRepository joinRequestRepository;
    private final FamilyRoleHistoryRepository roleHistoryRepository;
    private final UserRepository userRepository;
    private final JwtTokenService jwtTokenService;
    private final AuditService auditService;

    @Autowired(required = false)
    private NotificationService notificationService;

    @Autowired(required = false)
    private NotificationEmailService notificationEmailService;

    @Autowired(required = false)
    private GenealogyFamilyRepository genealogyFamilyRepository;

    public FamilyService(
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        FamilyInvitationRepository invitationRepository,
        FamilyInviteLinkRepository inviteLinkRepository,
        FamilyJoinRequestRepository joinRequestRepository,
        FamilyRoleHistoryRepository roleHistoryRepository,
        UserRepository userRepository,
        JwtTokenService jwtTokenService,
        AuditService auditService
    ) {
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.invitationRepository = invitationRepository;
        this.inviteLinkRepository = inviteLinkRepository;
        this.joinRequestRepository = joinRequestRepository;
        this.roleHistoryRepository = roleHistoryRepository;
        this.userRepository = userRepository;
        this.jwtTokenService = jwtTokenService;
        this.auditService = auditService;
    }

    @Transactional
    public FamilySummary createFamily(CurrentUser currentUser, CreateFamilyRequest req) {
        Family family = new Family();
        family.setName(req.name().trim());
        family.setDescription(trimToNull(req.description()));
        family.setAvatarUrl(trimToNull(req.avatarUrl()));
        family.setCreatedBy(currentUser.userId());
        // P2: default representative is creator / designated user
        family.setDefaultRepresentativeUserId(currentUser.userId());
        family.setStatus("ACTIVE");
        family = familyRepository.save(family);

        // P1: creator starts as OWNER and holds ADMIN privilege (1 person may hold both)
        FamilyMember owner = new FamilyMember();
        owner.setFamilyId(family.getId());
        owner.setUserId(currentUser.userId());
        owner.setRole("OWNER");
        owner.setAdmin(true);
        owner.setStatus("ACTIVE");
        owner.setJoinedAt(Instant.now());
        familyMemberRepository.save(owner);

        recordRoleHistory(family.getId(), currentUser.userId(), null, "OWNER", currentUser.userId(), "Family created");
        auditService.log(currentUser.userId(), "FAMILY", family.getId(), "FAMILY_CREATED", "FAMILY", family.getId(), null, null, "SUCCESS", null);

        return new FamilySummary(
            family.getId(),
            family.getName(),
            family.getDescription(),
            MediaStorageService.refreshIfSignedMediaUrl(family.getAvatarUrl()),
            family.getStatus(),
            "OWNER",
            true,
            1L,
            family.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<FamilySummary> listMyFamilies(CurrentUser currentUser) {
        List<FamilyMember> memberships = familyMemberRepository.findAllByUserIdAndStatus(currentUser.userId(), "ACTIVE");
        if (memberships.isEmpty()) {
            return List.of();
        }
        List<Long> familyIds = memberships.stream().map(FamilyMember::getFamilyId).toList();
        Map<Long, Family> familiesById = familyRepository.findAllById(familyIds).stream()
            .filter(f -> f.getDeletedAt() == null && "ACTIVE".equals(f.getStatus()))
            .collect(Collectors.toMap(Family::getId, Function.identity()));

        return memberships.stream()
            .filter(m -> familiesById.containsKey(m.getFamilyId()))
            .map(m -> {
                Family f = familiesById.get(m.getFamilyId());
                long count = familyMemberRepository.countByFamilyIdAndStatus(f.getId(), "ACTIVE");
                return new FamilySummary(
                    f.getId(),
                    f.getName(),
                    f.getDescription(),
                    MediaStorageService.refreshIfSignedMediaUrl(f.getAvatarUrl()),
                    f.getStatus(),
                    m.getRole(),
                    m.hasAdminPrivilege(),
                    count,
                    f.getCreatedAt()
                );
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public FamilyDetail getFamilyDetail(CurrentUser currentUser, Long familyId) {
        FamilyMember me = familyMemberRepository
            .findByFamilyIdAndUserIdAndStatus(familyId, currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));

        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(familyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));

        List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        List<Long> userIds = members.stream().map(FamilyMember::getUserId).toList();
        Map<Long, User> usersById = userRepository.findAllById(userIds).stream()
            .collect(Collectors.toMap(User::getId, Function.identity()));

        List<FamilyMemberItem> items = members.stream()
            .map(m -> {
                User u = usersById.get(m.getUserId());
                return new FamilyMemberItem(
                    m.getUserId(),
                    u != null ? u.getFullName() : "Member",
                    u != null ? u.getEmail() : "",
                    u != null ? u.getUsername() : null,
                    u != null && u.isShowPhone() ? u.getPhone() : null,
                    u != null ? MediaStorageService.refreshIfSignedMediaUrl(u.getAvatarUrl()) : null,
                    m.getRole(),
                    m.hasAdminPrivilege(),
                    m.getFamilyTitle(),
                    Objects.equals(family.getDefaultRepresentativeUserId(), m.getUserId()),
                    m.getJoinedAt()
                );
            })
            .toList();

        return new FamilyDetail(
            family.getId(),
            family.getName(),
            family.getDescription(),
            MediaStorageService.refreshIfSignedMediaUrl(family.getAvatarUrl()),
            family.getStatus(),
            family.getDefaultRepresentativeUserId(),
            me.getRole(),
            me.hasAdminPrivilege(),
            items,
            family.getCreatedAt()
        );
    }

    @Transactional
    public FamilyDetail updateFamily(CurrentUser currentUser, Long familyId, UpdateFamilyRequest req) {
        Family family = familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can update family details.");
        }

        if (req.name() != null && !req.name().isBlank()) family.setName(req.name().trim());
        if (req.description() != null) family.setDescription(trimToNull(req.description()));
        if (req.avatarUrl() != null) family.setAvatarUrl(trimToNull(req.avatarUrl()));
        familyRepository.save(family);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_UPDATED", "FAMILY", familyId, null, null, "SUCCESS", null);
        return getFamilyDetail(currentUser, familyId);
    }

    @Transactional
    public InvitationCreatedResponse createInvitation(CurrentUser currentUser, Long familyId, InviteMemberRequest req) {
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(familyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        // P1: OWNER or ADMIN can invite members
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can invite members.");
        }

        String rawEmail = trimToNull(req.email());
        String rawUsername = trimToNull(req.username());
        if ((rawEmail == null && rawUsername == null) || (rawEmail != null && rawUsername != null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide either email or username (not both).");
        }

        String rawToken = jwtTokenService.generateOpaqueToken();
        Instant expiresAt = Instant.now().plus(INVITATION_EXPIRY_DAYS, ChronoUnit.DAYS);

        FamilyInvitation invitation = new FamilyInvitation();
        invitation.setFamilyId(family.getId());
        invitation.setInvitedBy(currentUser.userId());
        invitation.setTokenHash(jwtTokenService.sha256Hex(rawToken));
        invitation.setStatus("PENDING");
        invitation.setExpiresAt(expiresAt);

        String method;
        String invitedEmail = null;
        String invitedUsername = null;

        if (rawUsername != null) {
            method = "USERNAME";
            String normalized = rawUsername.toLowerCase();
            if (normalized.startsWith("@")) normalized = normalized.substring(1).trim();
            User target = userRepository.findByUsernameIgnoreCaseAndDeletedAtIsNull(normalized)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No user found with that username."));
            if (familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, target.getId(), "ACTIVE").isPresent()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This user is already a member of the family.");
            }
            invitation.setInviteMethod("USERNAME");
            invitation.setInvitedUserId(target.getId());
            invitedUsername = target.getUsername();
        } else {
            method = "EMAIL";
            invitedEmail = rawEmail.toLowerCase();
            Optional<User> existingUser = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(invitedEmail);
            if (existingUser.isPresent()) {
                boolean alreadyMember = familyMemberRepository
                    .findByFamilyIdAndUserIdAndStatus(familyId, existingUser.get().getId(), "ACTIVE")
                    .isPresent();
                if (alreadyMember) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "This user is already a member of the family.");
                }
            }
            invitation.setInviteMethod("EMAIL");
            invitation.setInvitedEmail(invitedEmail);
            invitation.setInvitedUserId(existingUser.map(User::getId).orElse(null));
        }

        invitation = invitationRepository.save(invitation);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_MEMBER_INVITED", "FAMILY_INVITATION", invitation.getId(), null, null, "SUCCESS", method);
        String inviterName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse(currentUser.email());
        if (notificationService != null && invitation.getInvitedUserId() != null) {
            notificationService.create(
                invitation.getInvitedUserId(),
                "FAMILY_INVITATION",
                "Lời mời tham gia gia đình",
                inviterName + " mời bạn tham gia gia đình \"" + family.getName() + "\".",
                "FAMILY",
                familyId
            );
        }
        if (notificationEmailService != null && "EMAIL".equals(method) && invitedEmail != null) {
            notificationEmailService.sendFamilyInvitationEmail(invitedEmail, family.getName(), inviterName, rawToken);
        }
        return new InvitationCreatedResponse(
            invitation.getId(),
            method,
            invitedEmail,
            invitedUsername,
            "EMAIL".equals(method) ? rawToken : null,
            expiresAt,
            "EMAIL".equals(method)
                ? "Invitation created. Share the invite code with your family member."
                : "Invitation sent to @" + invitedUsername + ". They must accept to join."
        );
    }

    @Transactional(readOnly = true)
    public List<InvitationItem> listFamilyInvitations(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can view invitations.");
        }
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(familyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));

        List<FamilyInvitation> list = invitationRepository.findAllByFamilyIdAndStatusOrderByCreatedAtDesc(familyId, "PENDING");
        Map<Long, String> usernames = loadUsernames(list.stream().map(FamilyInvitation::getInvitedUserId).filter(Objects::nonNull).toList());
        return list.stream()
            .map(i -> new InvitationItem(
                i.getId(), i.getFamilyId(), family.getName(), i.getInviteMethod(),
                i.getInvitedEmail(), i.getInvitedUserId(), usernames.get(i.getInvitedUserId()),
                i.getStatus(), i.getExpiresAt(), i.getCreatedAt()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<InvitationItem> listMyPendingInvitations(CurrentUser currentUser) {
        List<FamilyInvitation> pending = invitationRepository.findPendingForUser(currentUser.email(), currentUser.userId());
        if (pending.isEmpty()) return List.of();
        List<Long> familyIds = pending.stream().map(FamilyInvitation::getFamilyId).distinct().toList();
        Map<Long, Family> families = familyRepository.findAllById(familyIds).stream()
            .collect(Collectors.toMap(Family::getId, Function.identity()));
        Map<Long, String> usernames = loadUsernames(pending.stream().map(FamilyInvitation::getInvitedUserId).filter(Objects::nonNull).toList());
        Instant now = Instant.now();
        return pending.stream()
            .filter(i -> i.getExpiresAt().isAfter(now))
            .map(i -> new InvitationItem(
                i.getId(),
                i.getFamilyId(),
                families.containsKey(i.getFamilyId()) ? families.get(i.getFamilyId()).getName() : "Family",
                i.getInviteMethod(),
                i.getInvitedEmail(),
                i.getInvitedUserId(),
                usernames.get(i.getInvitedUserId()),
                i.getStatus(),
                i.getExpiresAt(),
                i.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public MessageResponse revokeInvitation(CurrentUser currentUser, Long familyId, Long invitationId) {
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can revoke invitations.");
        }
        FamilyInvitation inv = invitationRepository.findByIdAndFamilyId(invitationId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
        if ("PENDING".equals(inv.getStatus())) {
            inv.setStatus("REVOKED");
            inv.setRespondedAt(Instant.now());
            invitationRepository.save(inv);
        }
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_INVITATION_REVOKED", "FAMILY_INVITATION", invitationId, null, null, "SUCCESS", null);
        return new MessageResponse("Invitation revoked.");
    }

    @Transactional
    public MessageResponse acceptInvitation(CurrentUser currentUser, String rawToken) {
        FamilyInvitation inv = invitationRepository.findByTokenHash(jwtTokenService.sha256Hex(rawToken.trim()))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));

        Instant now = Instant.now();
        if (!"PENDING".equals(inv.getStatus())) {
            throw new ResponseStatusException(HttpStatus.GONE, "Invitation is no longer active.");
        }
        if (inv.getExpiresAt().isBefore(now)) {
            inv.setStatus("EXPIRED");
            invitationRepository.save(inv);
            throw new ResponseStatusException(HttpStatus.GONE, "Invitation has expired.");
        }
        if (!isInvitationForUser(inv, currentUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This invitation was sent to a different account.");
        }

        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(inv.getFamilyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family is no longer active."));

        Optional<FamilyMember> existing = familyMemberRepository.findByFamilyIdAndUserId(family.getId(), currentUser.userId());
        if (existing.isPresent()) {
            FamilyMember m = existing.get();
            if ("ACTIVE".equals(m.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You are already a member of this family.");
            }
            m.setRole("MEMBER");
            m.setAdmin(false);
            m.setStatus("ACTIVE");
            m.setJoinedAt(now);
            m.setLeftAt(null);
            familyMemberRepository.save(m);
        } else {
            FamilyMember member = new FamilyMember();
            member.setFamilyId(family.getId());
            member.setUserId(currentUser.userId());
            member.setRole("MEMBER");
            member.setAdmin(false);
            member.setStatus("ACTIVE");
            member.setJoinedAt(now);
            familyMemberRepository.save(member);
        }

        inv.setInvitedUserId(currentUser.userId());
        inv.setStatus("ACCEPTED");
        inv.setRespondedAt(now);
        invitationRepository.save(inv);

        recordRoleHistory(family.getId(), currentUser.userId(), null, "MEMBER", currentUser.userId(), "Accepted invitation");
        auditService.log(currentUser.userId(), "FAMILY", family.getId(), "FAMILY_MEMBER_JOINED", "FAMILY_MEMBER", currentUser.userId(), null, null, "SUCCESS", null);
        notifyFamilyAdmins(
            family.getId(),
            currentUser.userId(),
            "FAMILY_MEMBER_JOINED",
            "Thành viên mới tham gia",
            userRepository.findById(currentUser.userId()).map(User::getFullName).orElse(currentUser.email())
                + " vừa chấp nhận lời mời vào gia đình \"" + family.getName() + "\".",
            false,
            null
        );
        return new MessageResponse("You have joined " + family.getName() + ".");
    }

    @Transactional
    public MessageResponse rejectInvitation(CurrentUser currentUser, String rawToken) {
        FamilyInvitation inv = invitationRepository.findByTokenHash(jwtTokenService.sha256Hex(rawToken.trim()))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
        if (!isInvitationForUser(inv, currentUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This invitation was sent to a different account.");
        }
        if ("PENDING".equals(inv.getStatus())) {
            inv.setStatus("REJECTED");
            inv.setRespondedAt(Instant.now());
            invitationRepository.save(inv);
        }
        return new MessageResponse("Invitation declined.");
    }

    @Transactional
    public MessageResponse acceptInvitationById(CurrentUser currentUser, Long invitationId) {
        FamilyInvitation inv = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
        return completeAcceptInvitation(currentUser, inv);
    }

    @Transactional
    public MessageResponse rejectInvitationById(CurrentUser currentUser, Long invitationId) {
        FamilyInvitation inv = invitationRepository.findById(invitationId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found."));
        if (!isInvitationForUser(inv, currentUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This invitation was sent to a different account.");
        }
        if ("PENDING".equals(inv.getStatus())) {
            inv.setStatus("REJECTED");
            inv.setRespondedAt(Instant.now());
            invitationRepository.save(inv);
        }
        return new MessageResponse("Invitation declined.");
    }

    private static final String FAM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom FAM_CODE_RANDOM = new SecureRandom();

    private String generateFamilyInviteCode() {
        StringBuilder sb = new StringBuilder("FAM-");
        for (int i = 0; i < 8; i++) {
            sb.append(FAM_CODE_ALPHABET.charAt(FAM_CODE_RANDOM.nextInt(FAM_CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    @Transactional
    public InviteLinkCreatedResponse createInviteLink(CurrentUser currentUser, Long familyId, CreateInviteLinkRequest req) {
        familyRepository.findByIdAndStatusAndDeletedAtIsNull(familyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can create invite links.");
        }

        int hours = (req != null && req.expiresInHours() != null) ? req.expiresInHours() : 168;
        Integer maxUses = req != null ? req.maxUses() : null;
        String rawCode = generateFamilyInviteCode();
        Instant expiresAt = Instant.now().plus(hours, ChronoUnit.HOURS);

        FamilyInviteLink link = new FamilyInviteLink();
        link.setFamilyId(familyId);
        link.setCreatedBy(currentUser.userId());
        link.setCode(rawCode);
        link.setTokenHash(jwtTokenService.sha256Hex(rawCode));
        link.setMaxUses(maxUses);
        link.setUsedCount(0);
        link.setExpiresAt(expiresAt);
        link = inviteLinkRepository.save(link);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_INVITE_LINK_CREATED", "FAMILY_INVITE_LINK", link.getId(), null, null, "SUCCESS", rawCode);
        return new InviteLinkCreatedResponse(link.getId(), rawCode, maxUses, 0, expiresAt);
    }

    @Transactional(readOnly = true)
    public List<InviteLinkItem> listInviteLinks(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can view invite links.");
        }
        Instant now = Instant.now();
        return inviteLinkRepository.findAllByFamilyIdAndRevokedAtIsNullOrderByCreatedAtDesc(familyId).stream()
            .filter(l -> l.getExpiresAt().isAfter(now))
            .map(l -> new InviteLinkItem(l.getId(), l.getCode(), l.getMaxUses(), l.getUsedCount(), l.getExpiresAt(), l.getCreatedAt()))
            .toList();
    }

    @Transactional
    public MessageResponse revokeInviteLink(CurrentUser currentUser, Long familyId, Long linkId) {
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can revoke invite links.");
        }
        FamilyInviteLink link = inviteLinkRepository.findByIdAndFamilyId(linkId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite link not found."));
        if (link.getRevokedAt() == null) {
            link.setRevokedAt(Instant.now());
            link.setRevokedBy(currentUser.userId());
            inviteLinkRepository.save(link);
        }
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_INVITE_LINK_REVOKED", "FAMILY_INVITE_LINK", linkId, null, null, "SUCCESS", null);
        return new MessageResponse("Invite link revoked.");
    }

    @Transactional
    public MessageResponse requestJoinViaLink(CurrentUser currentUser, String rawToken) {
        String trimmed = rawToken.trim();
        FamilyInviteLink link = inviteLinkRepository.findByCodeIgnoreCaseAndRevokedAtIsNull(trimmed.toUpperCase())
            .or(() -> inviteLinkRepository.findByTokenHash(jwtTokenService.sha256Hex(trimmed)))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite link not found."));
        Instant now = Instant.now();
        if (link.getRevokedAt() != null || link.getExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Invite link has expired or been revoked.");
        }
        if (link.getMaxUses() != null && link.getUsedCount() >= link.getMaxUses()) {
            throw new ResponseStatusException(HttpStatus.GONE, "Invite link has reached its usage limit.");
        }
        if (familyMemberRepository.findByFamilyIdAndUserIdAndStatus(link.getFamilyId(), currentUser.userId(), "ACTIVE").isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You are already a member of this family.");
        }
        if (joinRequestRepository.existsByFamilyIdAndUserIdAndStatus(link.getFamilyId(), currentUser.userId(), "PENDING")) {
            return new MessageResponse("Your join request is already pending approval.");
        }

        // P12: Link/QR always creates a PENDING join request requiring OWNER/ADMIN approval
        FamilyJoinRequest req = new FamilyJoinRequest();
        req.setFamilyId(link.getFamilyId());
        req.setInviteLinkId(link.getId());
        req.setUserId(currentUser.userId());
        req.setStatus("PENDING");
        joinRequestRepository.save(req);

        String famName = familyRepository.findById(link.getFamilyId()).map(Family::getName).orElse("Gia đình");
        String requesterName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse(currentUser.email());
        notifyFamilyAdmins(
            link.getFamilyId(),
            currentUser.userId(),
            "FAMILY_JOIN_REQUEST",
            "Yêu cầu tham gia gia đình",
            requesterName + " vừa xin tham gia \"" + famName + "\" qua liên kết mời và đang chờ duyệt.",
            true,
            famName
        );

        return new MessageResponse("Join request submitted. Waiting for OWNER or ADMIN approval.");
    }

    @Transactional(readOnly = true)
    public List<JoinRequestItem> listJoinRequests(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can view join requests.");
        }
        List<FamilyJoinRequest> list = joinRequestRepository.findAllByFamilyIdAndStatusOrderByCreatedAtDesc(familyId, "PENDING");
        if (list.isEmpty()) return List.of();
        Map<Long, User> users = userRepository.findAllById(list.stream().map(FamilyJoinRequest::getUserId).toList()).stream()
            .collect(Collectors.toMap(User::getId, Function.identity()));
        return list.stream()
            .map(r -> {
                User u = users.get(r.getUserId());
                return new JoinRequestItem(
                    r.getId(),
                    r.getUserId(),
                    u != null ? u.getFullName() : "User",
                    u != null ? u.getUsername() : null,
                    u != null ? MediaStorageService.refreshIfSignedMediaUrl(u.getAvatarUrl()) : null,
                    r.getStatus(),
                    r.getCreatedAt()
                );
            })
            .toList();
    }

    @Transactional
    public MessageResponse approveJoinRequest(CurrentUser currentUser, Long familyId, Long requestId, ReviewJoinRequest body) {
        familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can approve join requests.");
        }
        FamilyJoinRequest req = joinRequestRepository.findByIdAndFamilyId(requestId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Join request not found."));
        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Join request has already been processed.");
        }

        FamilyInviteLink link = inviteLinkRepository.findByIdForUpdate(req.getInviteLinkId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invite link not found."));
        Instant now = Instant.now();
        if (link.getMaxUses() != null && link.getUsedCount() >= link.getMaxUses()) {
            throw new ResponseStatusException(HttpStatus.GONE, "Invite link has reached its usage limit.");
        }

        addOrReactivateMember(familyId, req.getUserId(), currentUser.userId(), now, "Approved join request via invite link");

        link.setUsedCount(link.getUsedCount() + 1);
        inviteLinkRepository.save(link);

        req.setStatus("APPROVED");
        req.setReviewedBy(currentUser.userId());
        req.setReviewNote(body != null ? trimToNull(body.note()) : null);
        req.setReviewedAt(now);
        joinRequestRepository.save(req);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_JOIN_REQUEST_APPROVED", "FAMILY_JOIN_REQUEST", requestId, null, null, "SUCCESS", null);
        return new MessageResponse("Join request approved.");
    }

    @Transactional
    public MessageResponse rejectJoinRequest(CurrentUser currentUser, Long familyId, Long requestId, ReviewJoinRequest body) {
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can reject join requests.");
        }
        FamilyJoinRequest req = joinRequestRepository.findByIdAndFamilyId(requestId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Join request not found."));
        if ("PENDING".equals(req.getStatus())) {
            req.setStatus("REJECTED");
            req.setReviewedBy(currentUser.userId());
            req.setReviewNote(body != null ? trimToNull(body.note()) : null);
            req.setReviewedAt(Instant.now());
            joinRequestRepository.save(req);
        }
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_JOIN_REQUEST_REJECTED", "FAMILY_JOIN_REQUEST", requestId, null, null, "SUCCESS", null);
        return new MessageResponse("Join request rejected.");
    }

    private MessageResponse completeAcceptInvitation(CurrentUser currentUser, FamilyInvitation inv) {
        Instant now = Instant.now();
        if (!"PENDING".equals(inv.getStatus())) {
            throw new ResponseStatusException(HttpStatus.GONE, "Invitation is no longer active.");
        }
        if (inv.getExpiresAt().isBefore(now)) {
            inv.setStatus("EXPIRED");
            invitationRepository.save(inv);
            throw new ResponseStatusException(HttpStatus.GONE, "Invitation has expired.");
        }
        if (!isInvitationForUser(inv, currentUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This invitation was sent to a different account.");
        }
        Family family = familyRepository.findByIdAndStatusAndDeletedAtIsNull(inv.getFamilyId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family is no longer active."));

        addOrReactivateMember(family.getId(), currentUser.userId(), currentUser.userId(), now, "Accepted invitation");

        inv.setInvitedUserId(currentUser.userId());
        inv.setStatus("ACCEPTED");
        inv.setRespondedAt(now);
        invitationRepository.save(inv);

        auditService.log(currentUser.userId(), "FAMILY", family.getId(), "FAMILY_MEMBER_JOINED", "FAMILY_MEMBER", currentUser.userId(), null, null, "SUCCESS", null);
        return new MessageResponse("You have joined " + family.getName() + ".");
    }

    private void addOrReactivateMember(Long familyId, Long userId, Long actorId, Instant now, String reason) {
        Optional<FamilyMember> existing = familyMemberRepository.findByFamilyIdAndUserId(familyId, userId);
        if (existing.isPresent()) {
            FamilyMember m = existing.get();
            if ("ACTIVE".equals(m.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "User is already a member of this family.");
            }
            m.setRole("MEMBER");
            m.setAdmin(false);
            m.setStatus("ACTIVE");
            m.setJoinedAt(now);
            m.setLeftAt(null);
            familyMemberRepository.save(m);
        } else {
            FamilyMember member = new FamilyMember();
            member.setFamilyId(familyId);
            member.setUserId(userId);
            member.setRole("MEMBER");
            member.setAdmin(false);
            member.setStatus("ACTIVE");
            member.setJoinedAt(now);
            familyMemberRepository.save(member);
        }
        recordRoleHistory(familyId, userId, null, "MEMBER", actorId, reason);
    }

    private boolean isInvitationForUser(FamilyInvitation inv, CurrentUser user) {
        if (inv.getInvitedUserId() != null && Objects.equals(inv.getInvitedUserId(), user.userId())) {
            return true;
        }
        return inv.getInvitedEmail() != null && inv.getInvitedEmail().equalsIgnoreCase(user.email());
    }

    private Map<Long, String> loadUsernames(List<Long> userIds) {
        if (userIds.isEmpty()) return Map.of();
        return userRepository.findAllById(userIds).stream()
            .filter(u -> u.getUsername() != null)
            .collect(Collectors.toMap(User::getId, User::getUsername));
    }

    @Transactional
    public MessageResponse updateMemberRole(CurrentUser currentUser, Long familyId, Long targetUserId, UpdateRoleRequest req) {
        familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can update member roles.");
        }

        FamilyMember target = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, targetUserId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found."));

        String nextRole = req.role().trim().toUpperCase();
        if ("OWNER".equals(nextRole)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use transfer-ownership to change OWNER.");
        }
        // P1: Max 1 ADMIN per Family; cannot directly appoint a second ADMIN
        if ("ADMIN".equals(nextRole)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Each family can have at most one ADMIN. Use transfer-admin to hand over the ADMIN role.");
        }
        if (!"MEMBER".equals(nextRole) && !"VIEWER".equals(nextRole)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role must be MEMBER or VIEWER.");
        }
        if (target.isOwner() || target.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot downgrade OWNER or ADMIN directly; transfer the role first.");
        }

        String oldRole = target.getRole();
        target.setRole(nextRole);
        familyMemberRepository.save(target);

        recordRoleHistory(familyId, targetUserId, oldRole, nextRole, currentUser.userId(), trimToNull(req.reason()));
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_ROLE_CHANGED", "FAMILY_MEMBER", targetUserId, null, null, "SUCCESS", oldRole + "->" + nextRole);
        if (notificationService != null) {
            String famName = familyRepository.findById(familyId).map(Family::getName).orElse("Gia đình");
            notificationService.create(
                targetUserId,
                "FAMILY_ROLE_CHANGED",
                "Thay đổi vai trò trong gia đình",
                "Vai trò của bạn tại \"" + famName + "\" đã được cập nhật từ " + oldRole + " sang " + nextRole + ".",
                "FAMILY",
                familyId
            );
        }
        return new MessageResponse("Member role updated.");
    }

    @Transactional
    public MessageResponse updateMemberFamilyTitle(CurrentUser currentUser, Long familyId, Long targetUserId, UpdateFamilyTitleRequest req) {
        FamilyMember actor = familyMemberRepository
            .findByFamilyIdAndUserIdAndStatus(familyId, currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
        if (!actor.isOwner() && !actor.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Family OWNER or ADMIN can update member family titles.");
        }
        FamilyMember target = familyMemberRepository
            .findByFamilyIdAndUserIdAndStatus(familyId, targetUserId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found in this family."));

        String raw = req == null || req.familyTitle() == null ? "" : req.familyTitle().trim();
        String nextTitle = null;
        if (!raw.isEmpty()) {
            if (raw.length() > 60) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Family title cannot exceed 60 characters.");
            }
            String upper = raw.toUpperCase();
            java.util.Set<String> presets = java.util.Set.of(
                "FATHER", "MOTHER", "GRANDFATHER", "GRANDMOTHER",
                "AUNT_PATERNAL", "UNCLE_YOUNGER", "AUNT_MATERNAL", "UNCLE_OLDER",
                "BIOLOGICAL_CHILD", "ADOPTED_CHILD", "DAUGHTER_IN_LAW", "SON_IN_LAW",
                "CHILD", "SIBLING", "OTHER"
            );
            nextTitle = presets.contains(upper) ? upper : raw;
        }
        String prev = target.getFamilyTitle();
        target.setFamilyTitle(nextTitle);
        familyMemberRepository.save(target);
        auditService.log(
            currentUser.userId(), "FAMILY", familyId, "FAMILY_MEMBER_TITLE_UPDATED",
            "FAMILY_MEMBER", targetUserId, null, null, "SUCCESS",
            (prev == null ? "-" : prev) + " -> " + (nextTitle == null ? "-" : nextTitle)
        );
        return new MessageResponse("Member family title updated.");
    }

    @Transactional
    public MessageResponse transferAdmin(CurrentUser currentUser, Long familyId, TransferRoleRequest req) {
        Family family = familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the current ADMIN can transfer the ADMIN role.");
        }
        if (Objects.equals(currentUser.userId(), req.targetUserId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already hold the ADMIN role.");
        }

        FamilyMember target = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, req.targetUserId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target member not found."));

        // Release ADMIN first & flush so uk_family_single_active_admin never collides mid-transaction
        String oldMeRole = me.getRole();
        me.setAdmin(false);
        if (!me.isOwner()) {
            me.setRole("MEMBER");
        }
        familyMemberRepository.saveAndFlush(me);

        String oldTargetRole = target.getRole();
        target.setAdmin(true);
        if (!target.isOwner()) {
            target.setRole("ADMIN");
        }
        familyMemberRepository.save(target);

        // Policy: Family ADMIN is always the Default Representative; transferring ADMIN updates default representative too
        family.setDefaultRepresentativeUserId(target.getUserId());
        familyRepository.save(family);
        if (genealogyFamilyRepository != null) {
            List<GenealogyFamily> activeLinks = genealogyFamilyRepository.findAllByFamilyIdAndStatus(familyId, "ACTIVE");
            for (GenealogyFamily link : activeLinks) {
                link.setRepresentativeUserId(target.getUserId());
            }
            if (!activeLinks.isEmpty()) {
                genealogyFamilyRepository.saveAll(activeLinks);
            }
        }

        recordRoleHistory(familyId, me.getUserId(), oldMeRole, me.getRole(), currentUser.userId(), "Transferred ADMIN");
        recordRoleHistory(familyId, target.getUserId(), oldTargetRole, target.getRole(), currentUser.userId(), trimToNull(req.reason()));
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_ADMIN_TRANSFERRED", "FAMILY_MEMBER", target.getUserId(), null, null, "SUCCESS", trimToNull(req.reason()));
        String famNameAdmin = familyRepository.findById(familyId).map(Family::getName).orElse("Gia đình");
        String adminMsg = "Quyền Quản trị viên (ADMIN) của gia đình \"" + famNameAdmin + "\" vừa được chuyển giao cho bạn.";
        if (notificationService != null) {
            notificationService.create(target.getUserId(), "FAMILY_ROLE_CHANGED", "Nhận quyền Quản trị viên", adminMsg, "FAMILY", familyId);
        }
        if (notificationEmailService != null) {
            userRepository.findById(target.getUserId()).ifPresent(u ->
                notificationEmailService.sendSecurityAlertEmail(u.getEmail(), "Thay đổi quyền ADMIN gia đình", adminMsg)
            );
            userRepository.findById(currentUser.userId()).ifPresent(u ->
                notificationEmailService.sendSecurityAlertEmail(u.getEmail(), "Thay đổi quyền ADMIN gia đình", "Bạn đã chuyển quyền ADMIN của gia đình \"" + famNameAdmin + "\" cho thành viên khác.")
            );
        }
        return new MessageResponse("ADMIN role transferred successfully.");
    }

    @Transactional
    public MessageResponse transferOwnership(CurrentUser currentUser, Long familyId, TransferRoleRequest req) {
        familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the OWNER can transfer ownership.");
        }
        if (Objects.equals(currentUser.userId(), req.targetUserId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You are already the OWNER.");
        }

        FamilyMember target = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, req.targetUserId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target member not found."));

        // Release OWNER first & flush so uk_family_single_active_owner never collides mid-transaction
        me.setRole(me.isAdmin() ? "ADMIN" : "MEMBER");
        familyMemberRepository.saveAndFlush(me);

        String oldTargetRole = target.getRole();
        target.setRole("OWNER");
        familyMemberRepository.save(target);

        recordRoleHistory(familyId, me.getUserId(), "OWNER", me.getRole(), currentUser.userId(), "Transferred OWNER");
        recordRoleHistory(familyId, target.getUserId(), oldTargetRole, "OWNER", currentUser.userId(), trimToNull(req.reason()));
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_OWNER_TRANSFERRED", "FAMILY", familyId, null, null, "SUCCESS", trimToNull(req.reason()));
        String famNameOwner = familyRepository.findById(familyId).map(Family::getName).orElse("Gia đình");
        String ownerMsg = "Quyền Chủ gia đình (OWNER) của \"" + famNameOwner + "\" vừa được chuyển giao cho bạn.";
        if (notificationService != null) {
            notificationService.create(target.getUserId(), "FAMILY_ROLE_CHANGED", "Nhận quyền Chủ gia đình", ownerMsg, "FAMILY", familyId);
        }
        if (notificationEmailService != null) {
            userRepository.findById(target.getUserId()).ifPresent(u ->
                notificationEmailService.sendSecurityAlertEmail(u.getEmail(), "Thay đổi quyền OWNER gia đình", ownerMsg)
            );
            userRepository.findById(currentUser.userId()).ifPresent(u ->
                notificationEmailService.sendSecurityAlertEmail(u.getEmail(), "Thay đổi quyền OWNER gia đình", "Bạn đã chuyển quyền OWNER của gia đình \"" + famNameOwner + "\" cho thành viên khác.")
            );
        }
        return new MessageResponse("Ownership transferred successfully.");
    }

    @Transactional
    public MessageResponse removeMember(CurrentUser currentUser, Long familyId, Long targetUserId) {
        familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner() && !me.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can remove members.");
        }
        FamilyMember target = familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, targetUserId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found."));
        if (target.isOwner()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot remove the OWNER.");
        }
        if (target.hasAdminPrivilege() && !me.isOwner()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER can remove an ADMIN.");
        }
        target.setStatus("REMOVED");
        target.setAdmin(false);
        target.setLeftAt(Instant.now());
        familyMemberRepository.save(target);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_MEMBER_REMOVED", "FAMILY_MEMBER", targetUserId, null, null, "SUCCESS", null);
        return new MessageResponse("Member removed from family.");
    }

    @Transactional
    public MessageResponse leaveFamily(CurrentUser currentUser, Long familyId) {
        familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        long activeCount = familyMemberRepository.countByFamilyIdAndStatus(familyId, "ACTIVE");

        if (me.isOwner() && activeCount > 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Transfer ownership to another member before leaving.");
        }

        me.setStatus("LEFT");
        me.setAdmin(false);
        me.setLeftAt(Instant.now());
        familyMemberRepository.save(me);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_MEMBER_LEFT", "FAMILY_MEMBER", currentUser.userId(), null, null, "SUCCESS", null);
        String famNameLeft = familyRepository.findById(familyId).map(Family::getName).orElse("Gia đình");
        String leftName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse(currentUser.email());
        notifyFamilyAdmins(
            familyId,
            currentUser.userId(),
            "FAMILY_MEMBER_LEFT",
            "Thành viên rời gia đình",
            leftName + " vừa rời khỏi gia đình \"" + famNameLeft + "\".",
            false,
            null
        );
        return new MessageResponse("You have left the family.");
    }

    @Transactional
    public MessageResponse disbandFamily(CurrentUser currentUser, Long familyId) {
        Family family = familyRepository.findByIdForUpdate(familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        FamilyMember me = requireActiveMember(familyId, currentUser.userId());
        if (!me.isOwner()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the OWNER can disband the family.");
        }

        family.setStatus("DISBANDED");
        familyRepository.save(family);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_DISBANDED", "FAMILY", familyId, null, null, "SUCCESS", null);
        return new MessageResponse("Family has been disbanded.");
    }

    private FamilyMember requireActiveMember(Long familyId, Long userId) {
        return familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, userId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
    }

    private void recordRoleHistory(Long familyId, Long userId, String oldRole, String newRole, Long changedBy, String reason) {
        FamilyRoleHistory h = new FamilyRoleHistory();
        h.setFamilyId(familyId);
        h.setUserId(userId);
        h.setOldRole(oldRole);
        h.setNewRole(newRole);
        h.setChangedBy(changedBy);
        h.setReason(reason);
        roleHistoryRepository.save(h);
    }

    private void notifyFamilyAdmins(
        Long familyId,
        Long excludeUserId,
        String type,
        String title,
        String content,
        boolean sendJoinRequestEmail,
        String familyNameForEmail
    ) {
        if (notificationService == null && notificationEmailService == null) return;
        List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        String requesterName = excludeUserId != null
            ? userRepository.findById(excludeUserId).map(User::getFullName).orElse("Thành viên")
            : "Thành viên";
        for (FamilyMember m : members) {
            if (!m.isOwner() && !m.hasAdminPrivilege()) continue;
            if (Objects.equals(m.getUserId(), excludeUserId)) continue;
            if (notificationService != null) {
                notificationService.create(m.getUserId(), type, title, content, "FAMILY", familyId);
            }
            if (sendJoinRequestEmail && notificationEmailService != null) {
                userRepository.findById(m.getUserId()).ifPresent(u ->
                    notificationEmailService.sendJoinRequestApprovalEmail(u.getEmail(), familyNameForEmail, requesterName)
                );
            }
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }
}
