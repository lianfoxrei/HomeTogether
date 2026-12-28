package com.hometogether.auth.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.SecurityDtos.*;
import com.hometogether.auth.entity.AuthIdentity;
import com.hometogether.auth.entity.LoginHistory;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.entity.UserSession;
import com.hometogether.auth.repository.AuthIdentityRepository;
import com.hometogether.auth.repository.LoginHistoryRepository;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.security.CurrentUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccountSecurityServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private UserSessionRepository userSessionRepository;
    @Mock private LoginHistoryRepository loginHistoryRepository;
    @Mock private AuthIdentityRepository authIdentityRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private GoogleIdTokenVerifierService googleVerifier;
    @Mock private AuditService auditService;

    private AccountSecurityService service;
    private CurrentUser currentUser;
    private User user;

    @BeforeEach
    void setUp() {
        service = new AccountSecurityService(
            userRepository,
            userSessionRepository,
            loginHistoryRepository,
            authIdentityRepository,
            passwordEncoder,
            googleVerifier,
            auditService
        );
        currentUser = new CurrentUser(1L, "user@example.com", 100L);
        user = new User();
        ReflectionTestUtils.setField(user, "id", 1L);
        user.setEmail("user@example.com");
        user.setPasswordHash("hashed-old");
        user.setStatus("ACTIVE");
    }

    @Test
    void logout_revokesCurrentSessionWithLogoutReason() {
        UserSession session = sessionWithId(100L, 1L);
        when(userSessionRepository.findByIdAndUserId(100L, 1L)).thenReturn(Optional.of(session));

        service.logout(currentUser);

        assertThat(session.getRevokedAt()).isNotNull();
        assertThat(session.getLoggedOutAt()).isNotNull();
        assertThat(session.getRevokedReason()).isEqualTo("LOGOUT");
        verify(userSessionRepository).save(session);
        verify(auditService).logUserEvent(1L, "AUTH_LOGOUT", "USER_SESSION", 100L, "SUCCESS", null);
    }

    @Test
    void logoutAll_keepsCurrentSessionByDefault() {
        UserSession current = sessionWithId(100L, 1L);
        UserSession other = sessionWithId(101L, 1L);
        when(userSessionRepository.findAllByUserIdAndRevokedAtIsNull(1L)).thenReturn(List.of(current, other));

        service.logoutAll(currentUser, true);

        assertThat(current.getRevokedAt()).isNull();
        assertThat(other.getRevokedAt()).isNotNull();
        assertThat(other.getRevokedReason()).isEqualTo("LOGOUT_ALL");
    }

    @Test
    void changePassword_rejectsWrongCurrentPassword() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "hashed-old")).thenReturn(false);

        assertThatThrownBy(() -> service.changePassword(currentUser, new ChangePasswordRequest("wrong", "NewPass@123", true)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void changePassword_allowsGoogleOnlyUserToSetFirstPasswordAndRevokesOtherSessions() {
        user.setPasswordHash(null);
        UserSession current = sessionWithId(100L, 1L);
        UserSession other = sessionWithId(102L, 1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("NewPass@123")).thenReturn("hashed-new");
        when(userSessionRepository.findAllByUserIdAndRevokedAtIsNull(1L)).thenReturn(List.of(current, other));

        service.changePassword(currentUser, new ChangePasswordRequest(null, "NewPass@123", true));

        assertThat(user.getPasswordHash()).isEqualTo("hashed-new");
        assertThat(current.getRevokedAt()).isNull();
        assertThat(other.getRevokedAt()).isNotNull();
        assertThat(other.getRevokedReason()).isEqualTo("PASSWORD_CHANGE");
    }

    @Test
    void unlinkGoogle_rejectsWhenUserHasNoPassword() {
        user.setPasswordHash(null);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.unlinkGoogle(currentUser))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void linkGoogle_rejectsWhenSubBelongsToAnotherUser() {
        var verified = new GoogleIdTokenVerifierService.VerifiedGoogleAccount("sub-123", "g@example.com", true, "G", null);
        AuthIdentity otherIdentity = new AuthIdentity();
        otherIdentity.setUserId(2L);
        when(googleVerifier.verify("id-tok")).thenReturn(verified);
        when(authIdentityRepository.findByProviderAndProviderSubject("GOOGLE", "sub-123"))
            .thenReturn(Optional.of(otherIdentity));

        assertThatThrownBy(() -> service.linkGoogle(currentUser, "id-tok"))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void revokeSession_returns404ForAnotherUsersSession() {
        when(userSessionRepository.findByIdAndUserId(999L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.revokeSession(currentUser, 999L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void listActiveSessions_marksCurrentSession() {
        UserSession current = sessionWithId(100L, 1L);
        UserSession other = sessionWithId(101L, 1L);
        when(userSessionRepository.findAllByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByLastSeenAtDesc(eq(1L), any()))
            .thenReturn(List.of(current, other));

        List<SessionItem> items = service.listActiveSessions(currentUser);

        assertThat(items).hasSize(2);
        assertThat(items.get(0).isCurrent()).isTrue();
        assertThat(items.get(1).isCurrent()).isFalse();
    }

    @Test
    void getLoginHistory_queriesOnlyCurrentUser() {
        LoginHistory entry = new LoginHistory();
        ReflectionTestUtils.setField(entry, "id", 5L);
        entry.setUserId(1L);
        entry.setLoginMethod("PASSWORD");
        entry.setOutcome("SUCCESS");
        Page<LoginHistory> page = new PageImpl<>(List.of(entry), PageRequest.of(0, 10), 1);
        when(loginHistoryRepository.findFilteredByUserId(eq(1L), eq("SUCCESS"), eq(null), any()))
            .thenReturn(page);

        Page<LoginHistoryItem> result = service.getLoginHistory(currentUser, 0, 10, "SUCCESS", null);

        assertThat(result.getTotalElements()).isEqualTo(1);
        assertThat(result.getContent().get(0).outcome()).isEqualTo("SUCCESS");
    }

    private UserSession sessionWithId(Long id, Long userId) {
        UserSession s = new UserSession();
        ReflectionTestUtils.setField(s, "id", id);
        s.setUserId(userId);
        s.setExpiresAt(Instant.now().plusSeconds(3600));
        s.setLastSeenAt(Instant.now());
        return s;
    }
}
