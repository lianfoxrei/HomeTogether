package com.hometogether.family.service;

import com.hometogether.audit.service.AuditService;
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
import com.hometogether.family.repository.FamilyInvitationRepository;
import com.hometogether.family.repository.FamilyInviteLinkRepository;
import com.hometogether.family.repository.FamilyJoinRequestRepository;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.family.repository.FamilyRoleHistoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FamilyServiceTest {

    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private FamilyInvitationRepository invitationRepository;
    @Mock private FamilyInviteLinkRepository inviteLinkRepository;
    @Mock private FamilyJoinRequestRepository joinRequestRepository;
    @Mock private FamilyRoleHistoryRepository roleHistoryRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditService auditService;

    private JwtTokenService jwtTokenService;
    private FamilyService service;
    private CurrentUser ownerUser;
    private Family family;

    @BeforeEach
    void setUp() {
        jwtTokenService = new JwtTokenService(
            "test-secret-key-for-hometogether-jwt-at-least-32-bytes",
            3600, 259200, 604800
        );
        service = new FamilyService(
            familyRepository,
            familyMemberRepository,
            invitationRepository,
            inviteLinkRepository,
            joinRequestRepository,
            roleHistoryRepository,
            userRepository,
            jwtTokenService,
            auditService
        );
        ownerUser = new CurrentUser(1L, "owner@example.com", 10L);
        family = new Family();
        ReflectionTestUtils.setField(family, "id", 100L);
        family.setName("Gia đình Nguyễn");
        family.setCreatedBy(1L);
        family.setDefaultRepresentativeUserId(1L);
        family.setStatus("ACTIVE");
    }

    @Test
    void createFamily_setsCreatorAsOwnerAndAdminAndDefaultRepresentative() {
        when(familyRepository.save(any())).thenAnswer(inv -> {
            Family f = inv.getArgument(0);
            ReflectionTestUtils.setField(f, "id", 100L);
            return f;
        });

        FamilySummary res = service.createFamily(ownerUser, new CreateFamilyRequest("Nhà Nội", "Mô tả", null));

        assertThat(res.id()).isEqualTo(100L);
        assertThat(res.myRole()).isEqualTo("OWNER");
        assertThat(res.myIsAdmin()).isTrue();

        ArgumentCaptor<FamilyMember> cap = ArgumentCaptor.forClass(FamilyMember.class);
        verify(familyMemberRepository).save(cap.capture());
        assertThat(cap.getValue().getRole()).isEqualTo("OWNER");
        assertThat(cap.getValue().isAdmin()).isTrue();
        assertThat(cap.getValue().getStatus()).isEqualTo("ACTIVE");
    }

    @Test
    void getFamilyDetail_rejectsNonMemberWith403() {
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 2L, "ACTIVE"))
            .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getFamilyDetail(new CurrentUser(2L, "x@example.com", 1L), 100L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void createInvitation_rejectsRegularMember() {
        FamilyMember member = member(100L, 3L, "MEMBER", false);
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(100L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 3L, "ACTIVE")).thenReturn(Optional.of(member));

        assertThatThrownBy(() -> service.createInvitation(new CurrentUser(3L, "m@example.com", 1L), 100L, new InviteMemberRequest("new@example.com", null)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void createInvitation_allowsAdmin() {
        FamilyMember admin = member(100L, 2L, "ADMIN", true);
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(100L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 2L, "ACTIVE")).thenReturn(Optional.of(admin));
        when(userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull("new@example.com")).thenReturn(Optional.empty());
        when(invitationRepository.save(any())).thenAnswer(inv -> {
            FamilyInvitation fi = inv.getArgument(0);
            ReflectionTestUtils.setField(fi, "id", 55L);
            return fi;
        });

        InvitationCreatedResponse res = service.createInvitation(new CurrentUser(2L, "a@example.com", 1L), 100L, new InviteMemberRequest("new@example.com", null));

        assertThat(res.id()).isEqualTo(55L);
        assertThat(res.inviteToken()).isNotBlank();
    }

    @Test
    void acceptInvitation_addsMemberAndMarksAccepted() {
        String rawToken = "raw-invite-token";
        FamilyInvitation inv = new FamilyInvitation();
        ReflectionTestUtils.setField(inv, "id", 55L);
        inv.setFamilyId(100L);
        inv.setInvitedEmail("new@example.com");
        inv.setTokenHash(jwtTokenService.sha256Hex(rawToken));
        inv.setStatus("PENDING");
        inv.setExpiresAt(Instant.now().plus(2, ChronoUnit.DAYS));

        when(invitationRepository.findByTokenHash(jwtTokenService.sha256Hex(rawToken))).thenReturn(Optional.of(inv));
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(100L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserId(100L, 9L)).thenReturn(Optional.empty());

        service.acceptInvitation(new CurrentUser(9L, "new@example.com", 1L), rawToken);

        assertThat(inv.getStatus()).isEqualTo("ACCEPTED");
        verify(familyMemberRepository).save(any(FamilyMember.class));
    }

    @Test
    void acceptInvitation_rejectsExpiredInvitation() {
        String rawToken = "expired-token";
        FamilyInvitation inv = new FamilyInvitation();
        inv.setFamilyId(100L);
        inv.setInvitedEmail("new@example.com");
        inv.setTokenHash(jwtTokenService.sha256Hex(rawToken));
        inv.setStatus("PENDING");
        inv.setExpiresAt(Instant.now().minus(1, ChronoUnit.HOURS));

        when(invitationRepository.findByTokenHash(jwtTokenService.sha256Hex(rawToken))).thenReturn(Optional.of(inv));

        assertThatThrownBy(() -> service.acceptInvitation(new CurrentUser(9L, "new@example.com", 1L), rawToken))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.GONE);
    }

    @Test
    void updateMemberRole_rejectsAppointingSecondAdmin() {
        FamilyMember owner = member(100L, 1L, "OWNER", true);
        FamilyMember target = member(100L, 2L, "MEMBER", false);
        when(familyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 1L, "ACTIVE")).thenReturn(Optional.of(owner));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 2L, "ACTIVE")).thenReturn(Optional.of(target));

        assertThatThrownBy(() -> service.updateMemberRole(ownerUser, 100L, 2L, new UpdateRoleRequest("ADMIN", null)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void transferAdmin_movesAdminFromOwnerToMemberKeepingSingleAdmin() {
        FamilyMember owner = member(100L, 1L, "OWNER", true);
        FamilyMember target = member(100L, 2L, "MEMBER", false);
        when(familyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 1L, "ACTIVE")).thenReturn(Optional.of(owner));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 2L, "ACTIVE")).thenReturn(Optional.of(target));

        service.transferAdmin(ownerUser, 100L, new TransferRoleRequest(2L, "Nhường quyền"));

        assertThat(owner.getRole()).isEqualTo("OWNER");
        assertThat(owner.isAdmin()).isFalse();
        assertThat(target.getRole()).isEqualTo("ADMIN");
        assertThat(target.isAdmin()).isTrue();
    }

    @Test
    void transferAdmin_movesAdminFromAdminToMemberDemotingOldAdmin() {
        FamilyMember admin = member(100L, 2L, "ADMIN", true);
        FamilyMember target = member(100L, 3L, "MEMBER", false);
        when(familyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 2L, "ACTIVE")).thenReturn(Optional.of(admin));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 3L, "ACTIVE")).thenReturn(Optional.of(target));

        service.transferAdmin(new CurrentUser(2L, "a@example.com", 1L), 100L, new TransferRoleRequest(3L, null));

        assertThat(admin.getRole()).isEqualTo("MEMBER");
        assertThat(admin.isAdmin()).isFalse();
        assertThat(target.getRole()).isEqualTo("ADMIN");
        assertThat(target.isAdmin()).isTrue();
    }

    @Test
    void leaveFamily_rejectsOwnerWhenOtherActiveMembersExist() {
        FamilyMember owner = member(100L, 1L, "OWNER", true);
        when(familyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 1L, "ACTIVE")).thenReturn(Optional.of(owner));
        when(familyMemberRepository.countByFamilyIdAndStatus(100L, "ACTIVE")).thenReturn(2L);

        assertThatThrownBy(() -> service.leaveFamily(ownerUser, 100L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void createInvitation_byExactUsernameCreatesPendingInvitationWithoutToken() {
        FamilyMember owner = member(100L, 1L, "OWNER", true);
        User target = new User();
        ReflectionTestUtils.setField(target, "id", 8L);
        target.setUsername("luyendv");
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(100L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 1L, "ACTIVE")).thenReturn(Optional.of(owner));
        when(userRepository.findByUsernameIgnoreCaseAndDeletedAtIsNull("luyendv")).thenReturn(Optional.of(target));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 8L, "ACTIVE")).thenReturn(Optional.empty());
        when(invitationRepository.save(any())).thenAnswer(inv -> {
            FamilyInvitation fi = inv.getArgument(0);
            ReflectionTestUtils.setField(fi, "id", 60L);
            return fi;
        });

        InvitationCreatedResponse res = service.createInvitation(ownerUser, 100L, new InviteMemberRequest(null, "@LuyenDV"));

        assertThat(res.inviteMethod()).isEqualTo("USERNAME");
        assertThat(res.invitedUsername()).isEqualTo("luyendv");
        assertThat(res.inviteToken()).isNull();
    }

    @Test
    void requestJoinViaLink_createsPendingJoinRequestRequiringApproval() {
        String raw = "qr-link-token";
        FamilyInviteLink link = new FamilyInviteLink();
        ReflectionTestUtils.setField(link, "id", 12L);
        link.setFamilyId(100L);
        link.setTokenHash(jwtTokenService.sha256Hex(raw));
        link.setMaxUses(5);
        link.setUsedCount(1);
        link.setExpiresAt(Instant.now().plus(1, ChronoUnit.DAYS));

        when(inviteLinkRepository.findByTokenHash(jwtTokenService.sha256Hex(raw))).thenReturn(Optional.of(link));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 9L, "ACTIVE")).thenReturn(Optional.empty());
        when(joinRequestRepository.existsByFamilyIdAndUserIdAndStatus(100L, 9L, "PENDING")).thenReturn(false);

        service.requestJoinViaLink(new CurrentUser(9L, "u9@example.com", 1L), raw);

        verify(joinRequestRepository).save(any(FamilyJoinRequest.class));
    }

    @Test
    void approveJoinRequest_addsMemberAndIncrementsLinkUsedCount() {
        FamilyMember owner = member(100L, 1L, "OWNER", true);
        FamilyJoinRequest req = new FamilyJoinRequest();
        ReflectionTestUtils.setField(req, "id", 70L);
        req.setFamilyId(100L);
        req.setInviteLinkId(12L);
        req.setUserId(9L);
        req.setStatus("PENDING");

        FamilyInviteLink link = new FamilyInviteLink();
        ReflectionTestUtils.setField(link, "id", 12L);
        link.setFamilyId(100L);
        link.setMaxUses(5);
        link.setUsedCount(1);

        when(familyRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(100L, 1L, "ACTIVE")).thenReturn(Optional.of(owner));
        when(joinRequestRepository.findByIdAndFamilyId(70L, 100L)).thenReturn(Optional.of(req));
        when(inviteLinkRepository.findByIdForUpdate(12L)).thenReturn(Optional.of(link));
        when(familyMemberRepository.findByFamilyIdAndUserId(100L, 9L)).thenReturn(Optional.empty());

        service.approveJoinRequest(ownerUser, 100L, 70L, null);

        assertThat(req.getStatus()).isEqualTo("APPROVED");
        assertThat(link.getUsedCount()).isEqualTo(2);
        verify(familyMemberRepository).save(any(FamilyMember.class));
    }

    private FamilyMember member(Long familyId, Long userId, String role, boolean isAdmin) {
        FamilyMember m = new FamilyMember();
        m.setFamilyId(familyId);
        m.setUserId(userId);
        m.setRole(role);
        m.setAdmin(isAdmin);
        m.setStatus("ACTIVE");
        return m;
    }
}
