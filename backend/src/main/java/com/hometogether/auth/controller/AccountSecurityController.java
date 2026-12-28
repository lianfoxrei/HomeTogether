package com.hometogether.auth.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.dto.SecurityDtos.*;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.auth.service.AccountSecurityService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@RestController
public class AccountSecurityController {

    private final AccountSecurityService securityService;

    public AccountSecurityController(AccountSecurityService securityService) {
        this.securityService = securityService;
    }

    @PostMapping("/api/auth/logout")
    public MessageResponse logout(@AuthenticationPrincipal CurrentUser currentUser) {
        return securityService.logout(currentUser);
    }

    @PostMapping("/api/auth/logout-all")
    public MessageResponse logoutAll(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestBody(required = false) LogoutAllRequest request
    ) {
        boolean keepCurrent = request == null || request.keepCurrentSession() == null || request.keepCurrentSession();
        return securityService.logoutAll(currentUser, keepCurrent);
    }

    @PostMapping("/api/auth/change-password")
    public MessageResponse changePassword(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody ChangePasswordRequest request
    ) {
        return securityService.changePassword(currentUser, request);
    }

    @PostMapping("/api/auth/google/link")
    public MessageResponse linkGoogle(
        @AuthenticationPrincipal CurrentUser currentUser,
        @Valid @RequestBody LinkGoogleRequest request
    ) {
        return securityService.linkGoogle(currentUser, request.idToken());
    }

    @DeleteMapping("/api/auth/google/unlink")
    public MessageResponse unlinkGoogle(@AuthenticationPrincipal CurrentUser currentUser) {
        return securityService.unlinkGoogle(currentUser);
    }

    @GetMapping("/api/users/me/sessions")
    public List<SessionItem> listSessions(@AuthenticationPrincipal CurrentUser currentUser) {
        return securityService.listActiveSessions(currentUser);
    }

    @DeleteMapping("/api/users/me/sessions/{sessionId}")
    public MessageResponse revokeSession(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long sessionId
    ) {
        return securityService.revokeSession(currentUser, sessionId);
    }

    @GetMapping("/api/users/me/login-history")
    public PageResponse<LoginHistoryItem> getLoginHistory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(required = false) String outcome,
        @RequestParam(required = false) String loginMethod,
        @RequestParam(required = false) Instant cursorOccurredAt,
        @RequestParam(required = false) Long cursorId
    ) {
        Page<LoginHistoryItem> result = securityService.getLoginHistory(
            currentUser, page, size, outcome, loginMethod, cursorOccurredAt, cursorId
        );
        return new PageResponse<>(
            result.getContent(),
            result.getNumber(),
            result.getSize(),
            result.getTotalElements(),
            result.getTotalPages()
        );
    }
}
