package com.hometogether.admin.controller;

import com.hometogether.admin.service.AdminService;
import com.hometogether.admin.service.AdminService.*;
import com.hometogether.auth.dto.AuthDtos.AuthResponse;
import com.hometogether.auth.dto.AuthDtos.LoginRequest;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.auth.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    public record UpdateStatusRequest(@NotBlank String status) {}
    public record UpdateAdminRoleRequest(boolean systemAdmin) {}

    private final AdminService adminService;
    private final AuthService authService;
    private final UserRepository userRepository;

    public AdminController(AdminService adminService, AuthService authService, UserRepository userRepository) {
        this.adminService = adminService;
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/auth/login")
    public AuthResponse adminLogin(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User candidate = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail).orElse(null);
        if (candidate != null && !candidate.isSystemAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account does not have system administrator privileges.");
        }
        AuthResponse response = authService.login(request, httpRequest);
        if (candidate == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account does not have system administrator privileges.");
        }
        return response;
    }

    @GetMapping("/overview")
    public AdminOverview getOverview(@AuthenticationPrincipal CurrentUser user) {
        return adminService.getOverview(user);
    }

    @GetMapping("/users")
    public PagedResult<AdminUserItem> listUsers(
        @AuthenticationPrincipal CurrentUser user,
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String role,
        @RequestParam(defaultValue = "NEWEST") String sortBy,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "15") int size
    ) {
        return adminService.listUsers(user, search, status, role, sortBy, page, size);
    }

    @PatchMapping("/users/{userId}/status")
    public AdminUserItem updateUserStatus(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long userId,
        @RequestBody UpdateStatusRequest req
    ) {
        return adminService.updateUserStatus(user, userId, req.status());
    }

    @PatchMapping("/users/{userId}/admin-role")
    public AdminUserItem updateUserAdminRole(
        @AuthenticationPrincipal CurrentUser user,
        @PathVariable Long userId,
        @RequestBody UpdateAdminRoleRequest req
    ) {
        return adminService.updateUserAdminRole(user, userId, req.systemAdmin());
    }

    @GetMapping("/families")
    public PagedResult<AdminFamilyItem> listFamilies(
        @AuthenticationPrincipal CurrentUser user,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "NEWEST") String sortBy,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "15") int size
    ) {
        return adminService.listFamilies(user, search, sortBy, page, size);
    }

    @GetMapping("/genealogies")
    public PagedResult<AdminGenealogyItem> listGenealogies(
        @AuthenticationPrincipal CurrentUser user,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "NEWEST") String sortBy,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "15") int size
    ) {
        return adminService.listGenealogies(user, search, sortBy, page, size);
    }

    @GetMapping("/audit-logs")
    public PagedResult<AdminAuditItem> listAuditLogs(
        @AuthenticationPrincipal CurrentUser user,
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String scopeType,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return adminService.listAuditLogs(user, search, scopeType, page, size);
    }
}
