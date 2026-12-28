package com.hometogether.auth.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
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
import com.hometogether.notification.service.NotificationEmailService;
import com.hometogether.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class AccountSecurityService {

    private final UserRepository userRepository;
    private final UserSessionRepository userSessionRepository;
    private final LoginHistoryRepository loginHistoryRepository;
    private final AuthIdentityRepository authIdentityRepository;
    private final PasswordEncoder passwordEncoder;
    private final GoogleIdTokenVerifierService googleVerifier;
    private final AuditService auditService;

    @Autowired(required = false)
    private NotificationService notificationService;

    @Autowired(required = false)
    private NotificationEmailService notificationEmailService;

    public AccountSecurityService(
        UserRepository userRepository,
        UserSessionRepository userSessionRepository,
        LoginHistoryRepository loginHistoryRepository,
        AuthIdentityRepository authIdentityRepository,
        PasswordEncoder passwordEncoder,
        GoogleIdTokenVerifierService googleVerifier,
        AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.userSessionRepository = userSessionRepository;
        this.loginHistoryRepository = loginHistoryRepository;
        this.authIdentityRepository = authIdentityRepository;
        this.passwordEncoder = passwordEncoder;
        this.googleVerifier = googleVerifier;
        this.auditService = auditService;
    }

    @Transactional
    public MessageResponse logout(CurrentUser currentUser) {
        UserSession session = userSessionRepository
            .findByIdAndUserId(currentUser.sessionId(), currentUser.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found."));

        Instant now = Instant.now();
        session.setLoggedOutAt(now);
        session.setRevokedAt(now);
        session.setRevokedReason("LOGOUT");
        userSessionRepository.save(session);

        auditService.logUserEvent(currentUser.userId(), "AUTH_LOGOUT", "USER_SESSION", session.getId(), "SUCCESS", null);
        return new MessageResponse("Signed out successfully.");
    }

    @Transactional
    public MessageResponse logoutAll(CurrentUser currentUser, boolean keepCurrentSession) {
        List<UserSession> activeSessions = userSessionRepository.findAllByUserIdAndRevokedAtIsNull(currentUser.userId());
        Instant now = Instant.now();
        int revokedCount = 0;
        for (UserSession session : activeSessions) {
            if (keepCurrentSession && Objects.equals(session.getId(), currentUser.sessionId())) {
                continue;
            }
            session.setRevokedAt(now);
            session.setRevokedReason("LOGOUT_ALL");
            revokedCount++;
        }
        userSessionRepository.saveAll(activeSessions);

        auditService.logUserEvent(
            currentUser.userId(),
            "AUTH_LOGOUT_ALL",
            "USER",
            currentUser.userId(),
            "SUCCESS",
            "revokedCount=" + revokedCount
        );
        return new MessageResponse("Other sessions have been signed out.");
    }

    @Transactional
    public MessageResponse changePassword(CurrentUser currentUser, ChangePasswordRequest req) {
        User user = userRepository.findById(currentUser.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));

        if (user.getPasswordHash() != null) {
            if (req.currentPassword() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
            }
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        boolean revokeOthers = req.revokeOtherSessions() == null || req.revokeOtherSessions();
        if (revokeOthers) {
            Instant now = Instant.now();
            List<UserSession> activeSessions = userSessionRepository.findAllByUserIdAndRevokedAtIsNull(currentUser.userId());
            for (UserSession session : activeSessions) {
                if (!Objects.equals(session.getId(), currentUser.sessionId())) {
                    session.setRevokedAt(now);
                    session.setRevokedReason("PASSWORD_CHANGE");
                }
            }
            userSessionRepository.saveAll(activeSessions);
        }

        auditService.logUserEvent(currentUser.userId(), "AUTH_PASSWORD_CHANGED", "USER", currentUser.userId(), "SUCCESS", null);
        if (notificationService != null) {
            notificationService.create(
                currentUser.userId(),
                "SECURITY_PASSWORD_CHANGED",
                "Mật khẩu đã được thay đổi",
                "Mật khẩu tài khoản HomeTogether của bạn vừa được cập nhật.",
                "SECURITY",
                currentUser.userId()
            );
        }
        if (notificationEmailService != null) {
            notificationEmailService.sendSecurityAlertEmail(
                user.getEmail(),
                "Mật khẩu tài khoản vừa được thay đổi",
                "Mật khẩu tài khoản HomeTogether của bạn vừa được đổi thành công." + (revokeOthers ? " Các thiết bị khác đã được đăng xuất." : "")
            );
        }
        return new MessageResponse("Password updated successfully.");
    }

    @Transactional
    public MessageResponse linkGoogle(CurrentUser currentUser, String idToken) {
        GoogleIdTokenVerifierService.VerifiedGoogleAccount verified = googleVerifier.verify(idToken);

        Optional<AuthIdentity> existing =
            authIdentityRepository.findByProviderAndProviderSubject("GOOGLE", verified.sub());
        if (existing.isPresent()) {
            if (Objects.equals(existing.get().getUserId(), currentUser.userId())) {
                return new MessageResponse("Google account is already linked.");
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This Google account is already linked to another user.");
        }

        Optional<AuthIdentity> userGoogle = authIdentityRepository.findByUserIdAndProvider(currentUser.userId(), "GOOGLE");
        if (userGoogle.isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Your account is already linked to a Google account.");
        }

        AuthIdentity identity = new AuthIdentity();
        identity.setUserId(currentUser.userId());
        identity.setProvider("GOOGLE");
        identity.setProviderSubject(verified.sub());
        identity.setProviderEmail(verified.email());
        identity.setEmailVerified(verified.emailVerified());
        authIdentityRepository.save(identity);

        auditService.logUserEvent(currentUser.userId(), "AUTH_GOOGLE_LINKED", "AUTH_IDENTITY", identity.getId(), "SUCCESS", null);
        return new MessageResponse("Google account linked successfully.");
    }

    @Transactional
    public MessageResponse unlinkGoogle(CurrentUser currentUser) {
        User user = userRepository.findById(currentUser.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));

        if (user.getPasswordHash() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please set a password before unlinking your Google account."
            );
        }

        AuthIdentity identity = authIdentityRepository.findByUserIdAndProvider(currentUser.userId(), "GOOGLE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No linked Google account found."));

        Long identityId = identity.getId();
        authIdentityRepository.delete(identity);

        auditService.logUserEvent(currentUser.userId(), "AUTH_GOOGLE_UNLINKED", "AUTH_IDENTITY", identityId, "SUCCESS", null);
        return new MessageResponse("Google account unlinked successfully.");
    }

    @Transactional(readOnly = true)
    public List<SessionItem> listActiveSessions(CurrentUser currentUser) {
        List<UserSession> sessions = userSessionRepository
            .findAllByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByLastSeenAtDesc(currentUser.userId(), Instant.now());
        return sessions.stream()
            .map(s -> new SessionItem(
                s.getId(),
                s.getDeviceType(),
                s.getDeviceName(),
                s.getOperatingSystem(),
                s.getBrowser(),
                s.getIpAddress(),
                s.getLocationCountry(),
                s.getLocationRegion(),
                s.getLocationCity(),
                s.getLocationSource(),
                s.getLastSeenAt(),
                s.getCreatedAt(),
                s.getExpiresAt(),
                Objects.equals(s.getId(), currentUser.sessionId())
            ))
            .toList();
    }

    @Transactional
    public MessageResponse revokeSession(CurrentUser currentUser, Long sessionId) {
        UserSession session = userSessionRepository
            .findByIdAndUserId(sessionId, currentUser.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found."));

        if (session.getRevokedAt() == null) {
            session.setRevokedAt(Instant.now());
            session.setRevokedReason("REMOTE_REVOKE");
            userSessionRepository.save(session);
        }

        auditService.logUserEvent(currentUser.userId(), "AUTH_SESSION_REVOKED", "USER_SESSION", sessionId, "SUCCESS", null);
        return new MessageResponse("Session revoked successfully.");
    }

    @Transactional(readOnly = true)
    public Page<LoginHistoryItem> getLoginHistory(
        CurrentUser currentUser,
        int page,
        int size,
        String outcome,
        String loginMethod
    ) {
        return getLoginHistory(currentUser, page, size, outcome, loginMethod, null, null);
    }

    @Transactional(readOnly = true)
    public Page<LoginHistoryItem> getLoginHistory(
        CurrentUser currentUser,
        int page,
        int size,
        String outcome,
        String loginMethod,
        Instant cursorOccurredAt,
        Long cursorId
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        String cleanOutcome = (outcome == null || outcome.isBlank()) ? null : outcome.trim().toUpperCase();
        String cleanMethod = (loginMethod == null || loginMethod.isBlank()) ? null : loginMethod.trim().toUpperCase();

        if (cursorOccurredAt != null && cursorId != null) {
            List<LoginHistoryItem> items = loginHistoryRepository.findFilteredByUserIdAfterCursor(
                currentUser.userId(),
                cleanOutcome,
                cleanMethod,
                cursorOccurredAt,
                cursorId,
                PageRequest.of(0, safeSize)
            ).stream().map(this::toLoginHistoryItem).toList();
            return new PageImpl<>(items, PageRequest.of(0, safeSize), items.size());
        }

        Page<LoginHistory> results = loginHistoryRepository.findFilteredByUserId(
            currentUser.userId(),
            cleanOutcome,
            cleanMethod,
            PageRequest.of(safePage, safeSize)
        );
        return results.map(this::toLoginHistoryItem);
    }

    private LoginHistoryItem toLoginHistoryItem(LoginHistory lh) {
        return new LoginHistoryItem(
            lh.getId(),
            lh.getSessionId(),
            lh.getLoginMethod(),
            lh.getOutcome(),
            lh.getFailureReason(),
            lh.getDeviceType(),
            lh.getDeviceName(),
            lh.getOperatingSystem(),
            lh.getBrowser(),
            lh.getIpAddress(),
            lh.getLocationCountry(),
            lh.getLocationRegion(),
            lh.getLocationCity(),
            lh.getLocationSource(),
            lh.isSuspicious(),
            lh.getSuspiciousReason(),
            lh.getOccurredAt()
        );
    }
}
