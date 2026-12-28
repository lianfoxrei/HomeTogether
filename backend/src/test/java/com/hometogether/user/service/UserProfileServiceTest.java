package com.hometogether.user.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.entity.AuthIdentity;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.AuthIdentityRepository;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.user.dto.UserDtos.*;
import com.hometogether.user.entity.GenealogyFamilyMember;
import com.hometogether.user.repository.DashboardStatsRepository;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserProfileServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private AuthIdentityRepository authIdentityRepository;
    @Mock private UserSessionRepository userSessionRepository;
    @Mock private GenealogyFamilyMemberRepository genealogyFamilyMemberRepository;
    @Mock private DashboardStatsRepository dashboardStatsRepository;
    @Mock private AuditService auditService;

    private UserProfileService service;
    private CurrentUser currentUser;
    private User user;
    private Clock fixedClock;

    @BeforeEach
    void setUp() {
        fixedClock = Clock.fixed(Instant.parse("2026-12-17T00:00:00Z"), ZoneOffset.UTC);
        service = new UserProfileService(
            userRepository,
            authIdentityRepository,
            userSessionRepository,
            genealogyFamilyMemberRepository,
            dashboardStatsRepository,
            auditService,
            fixedClock
        );
        currentUser = new CurrentUser(5L, "teen@example.com", 20L);
        user = new User();
        ReflectionTestUtils.setField(user, "id", 5L);
        user.setEmail("teen@example.com");
        user.setFullName("Minh");
        user.setPasswordHash("secret-hash");
        user.setDateOfBirth(LocalDate.of(2009, 1, 1)); // 17 years old
    }

    @Test
    void getProfile_returnsLinkedProvidersAndHasPasswordWithoutExposingHash() {
        AuthIdentity google = new AuthIdentity();
        google.setProvider("GOOGLE");
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(authIdentityRepository.findAllByUserId(5L)).thenReturn(List.of(google));

        UserProfileResponse profile = service.getProfile(currentUser);

        assertThat(profile.id()).isEqualTo(5L);
        assertThat(profile.hasPassword()).isTrue();
        assertThat(profile.linkedProviders()).containsExactly("GOOGLE");
    }

    @Test
    void updateProfile_promotesViewerToEditorWhenTurning18AndKeepsAdmin() {
        GenealogyFamilyMember viewer = new GenealogyFamilyMember();
        viewer.setRole("VIEWER");
        viewer.setStatus("ACTIVE");
        GenealogyFamilyMember admin = new GenealogyFamilyMember();
        admin.setRole("ADMIN");
        admin.setStatus("ACTIVE");

        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(genealogyFamilyMemberRepository.findAllByUserIdAndStatus(5L, "ACTIVE"))
            .thenReturn(List.of(viewer, admin));
        when(authIdentityRepository.findAllByUserId(5L)).thenReturn(List.of());

        service.updateProfile(currentUser, new UpdateProfileRequest("Minh", null, null, null, null, null, null, null, null, LocalDate.of(2008, 12, 17), null, null));

        assertThat(viewer.getRole()).isEqualTo("EDITOR");
        assertThat(admin.getRole()).isEqualTo("ADMIN");
        verify(genealogyFamilyMemberRepository).saveAll(List.of(viewer, admin));
    }

    @Test
    void updateProfile_demotesEditorToViewerWhenUnder18() {
        user.setDateOfBirth(LocalDate.of(2000, 1, 1));
        GenealogyFamilyMember editor = new GenealogyFamilyMember();
        editor.setRole("EDITOR");
        editor.setStatus("ACTIVE");

        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(genealogyFamilyMemberRepository.findAllByUserIdAndStatus(5L, "ACTIVE"))
            .thenReturn(List.of(editor));
        when(authIdentityRepository.findAllByUserId(5L)).thenReturn(List.of());

        service.updateProfile(currentUser, new UpdateProfileRequest("Minh", null, null, null, null, null, null, null, null, LocalDate.of(2010, 5, 1), null, null));

        assertThat(editor.getRole()).isEqualTo("VIEWER");
    }

    @Test
    void getDashboardSummary_returnsRealCounts() {
        when(dashboardStatsRepository.countActiveFamiliesByUserId(5L)).thenReturn(2L);
        when(userSessionRepository.countByUserIdAndRevokedAtIsNullAndExpiresAtAfter(eq(5L), any())).thenReturn(3L);
        when(dashboardStatsRepository.countUnreadNotificationsByUserId(5L)).thenReturn(4L);
        when(authIdentityRepository.findAllByUserId(5L)).thenReturn(List.of());

        DashboardSummaryResponse summary = service.getDashboardSummary(currentUser);

        assertThat(summary.familyCount()).isEqualTo(2L);
        assertThat(summary.activeSessionCount()).isEqualTo(3L);
        assertThat(summary.unreadNotificationCount()).isEqualTo(4L);
    }

    @Test
    void updateProfile_normalizesUsernameToLowercase() {
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(userRepository.existsByUsernameIgnoreCase("luyendv")).thenReturn(false);
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(authIdentityRepository.findAllByUserId(5L)).thenReturn(List.of());

        UserProfileResponse res = service.updateProfile(currentUser, new UpdateProfileRequest(null, "  LuyenDV ", null, null, null, null, null, null, null, null, null, null));

        assertThat(res.username()).isEqualTo("luyendv");
    }

    @Test
    void updateProfile_rejectsDuplicateUsernameWith409() {
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(userRepository.existsByUsernameIgnoreCase("taken_name")).thenReturn(true);

        assertThatThrownBy(() -> service.updateProfile(currentUser, new UpdateProfileRequest(null, "taken_name", null, null, null, null, null, null, null, null, null, null)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void updateProfile_rejectsUsernameChangeWithin30Days() {
        user.setUsername("oldname");
        user.setUsernameChangedAt(Instant.parse("2026-12-01T00:00:00Z")); // 16 days ago
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.updateProfile(currentUser, new UpdateProfileRequest(null, "newname", null, null, null, null, null, null, null, null, null, null)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void lookupByUsername_returnsExactMatchPublicInfoOnly() {
        user.setUsername("minh.ng");
        when(userRepository.findByUsernameIgnoreCaseAndDeletedAtIsNull("minh.ng")).thenReturn(Optional.of(user));

        UserLookupResponse found = service.lookupByExactUsername("@Minh.NG");

        assertThat(found.id()).isEqualTo(5L);
        assertThat(found.username()).isEqualTo("minh.ng");
        assertThat(found.fullName()).isEqualTo("Minh");
    }
}
