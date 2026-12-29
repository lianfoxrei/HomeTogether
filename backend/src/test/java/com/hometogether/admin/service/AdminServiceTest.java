package com.hometogether.admin.service;

import com.hometogether.audit.repository.AuditLogRepository;
import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.memory.repository.MemoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private UserSessionRepository sessionRepository;
    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private GenealogyRepository genealogyRepository;
    @Mock private GenealogyFamilyRepository genealogyFamilyRepository;
    @Mock private MemoryRepository memoryRepository;
    @Mock private FinanceTransactionRepository transactionRepository;
    @Mock private AuditLogRepository auditLogRepository;
    @Mock private AuditService auditService;

    private AdminService adminService;

    @BeforeEach
    void setUp() {
        adminService = new AdminService(
            userRepository, sessionRepository, familyRepository, familyMemberRepository,
            genealogyRepository, genealogyFamilyRepository, memoryRepository,
            transactionRepository, auditLogRepository, auditService
        );
    }

    private User makeUser(Long id, String email, String role, String status) {
        User u = new User();
        ReflectionTestUtils.setField(u, "id", id);
        u.setEmail(email);
        u.setFullName(email);
        u.setSystemRole(role);
        u.setStatus(status);
        return u;
    }

    @Test
    void updateUserStatus_forbidsLockingSuperAdminOrSubAdmin() {
        User actor = makeUser(1L, "sa1@example.com", "SUPER_ADMIN", "ACTIVE");
        User otherAdmin = makeUser(2L, "sa2@example.com", "SUPER_ADMIN", "ACTIVE");
        when(userRepository.findById(1L)).thenReturn(Optional.of(actor));
        when(userRepository.findById(2L)).thenReturn(Optional.of(otherAdmin));

        assertThatThrownBy(() -> adminService.updateUserStatus(new CurrentUser(1L, "sa1@example.com", 1L), 2L, "LOCKED"))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void updateUserAdminRole_forbidsDemotingSuperAdmin() {
        User actor = makeUser(1L, "sa1@example.com", "SUPER_ADMIN", "ACTIVE");
        User target = makeUser(2L, "sa2@example.com", "SUPER_ADMIN", "ACTIVE");
        when(userRepository.findById(1L)).thenReturn(Optional.of(actor));
        when(userRepository.findById(2L)).thenReturn(Optional.of(target));

        assertThatThrownBy(() -> adminService.updateUserAdminRole(new CurrentUser(1L, "sa1@example.com", 1L), 2L, false))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void updateUserAdminRole_forbidsSubAdminDemotingPeerSubAdmin() {
        User actor = makeUser(3L, "sub1@example.com", "SUB_ADMIN", "ACTIVE");
        User target = makeUser(4L, "sub2@example.com", "SUB_ADMIN", "ACTIVE");
        when(userRepository.findById(3L)).thenReturn(Optional.of(actor));
        when(userRepository.findById(4L)).thenReturn(Optional.of(target));

        assertThatThrownBy(() -> adminService.updateUserAdminRole(new CurrentUser(3L, "sub1@example.com", 1L), 4L, false))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void updateUserStatus_locksRegularUserAndRevokesSessions() {
        User actor = makeUser(1L, "sa@example.com", "SUPER_ADMIN", "ACTIVE");
        User target = makeUser(10L, "u@example.com", "USER", "ACTIVE");
        when(userRepository.findById(1L)).thenReturn(Optional.of(actor));
        when(userRepository.findById(10L)).thenReturn(Optional.of(target));
        when(sessionRepository.findAll()).thenReturn(List.of());
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AdminService.AdminUserItem res = adminService.updateUserStatus(new CurrentUser(1L, "sa@example.com", 1L), 10L, "LOCKED");
        assertThat(res.status()).isEqualTo("LOCKED");
    }

    @Test
    void nonAdminUser_rejectedWith403() {
        User regular = makeUser(10L, "u@example.com", "USER", "ACTIVE");
        when(userRepository.findById(10L)).thenReturn(Optional.of(regular));

        assertThatThrownBy(() -> adminService.updateUserStatus(new CurrentUser(10L, "u@example.com", 1L), 11L, "LOCKED"))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }
}
