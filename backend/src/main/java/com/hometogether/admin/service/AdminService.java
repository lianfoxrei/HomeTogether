package com.hometogether.admin.service;

import com.hometogether.audit.entity.AuditLog;
import com.hometogether.audit.repository.AuditLogRepository;
import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.entity.UserSession;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.Family;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.entity.FinanceTransaction;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.memory.repository.MemoryRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
public class AdminService {

    public record MonthlyTrendPoint(
        String month,
        long newUsers,
        long newFamilies,
        long newTransactions
    ) {}

    public record AdminOverview(
        long totalUsers,
        long activeUsers,
        long lockedUsers,
        long superAdminCount,
        long subAdminCount,
        long totalFamilies,
        long totalGenealogies,
        long totalMemories,
        long totalTransactions,
        long activeSessions,
        List<MonthlyTrendPoint> monthlySeries
    ) {}

    public record AdminUserItem(
        Long id,
        String email,
        String username,
        String fullName,
        String status,
        boolean systemAdmin,
        String systemRole,
        boolean emailVerified,
        Instant lastLoginAt,
        Instant createdAt,
        boolean canLock,
        boolean canPromote,
        boolean canDemote
    ) {}

    public record AdminFamilyItem(
        Long id,
        String name,
        String status,
        long memberCount,
        Instant createdAt
    ) {}

    public record AdminGenealogyItem(
        Long id,
        String name,
        String status,
        long linkedFamilyCount,
        Instant createdAt
    ) {}

    public record AdminAuditItem(
        Long id,
        Long actorUserId,
        String actorName,
        String scopeType,
        Long scopeId,
        String action,
        String targetType,
        Long targetId,
        String targetLabel,
        String outcome,
        String detail,
        Instant createdAt
    ) {}

    public record PagedResult<T>(List<T> items, int page, int size, long totalItems, int totalPages) {}

    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final MemoryRepository memoryRepository;
    private final FinanceTransactionRepository transactionRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditService auditService;

    public AdminService(
        UserRepository userRepository,
        UserSessionRepository sessionRepository,
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        MemoryRepository memoryRepository,
        FinanceTransactionRepository transactionRepository,
        AuditLogRepository auditLogRepository,
        AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.memoryRepository = memoryRepository;
        this.transactionRepository = transactionRepository;
        this.auditLogRepository = auditLogRepository;
        this.auditService = auditService;
    }

    private User requireSystemAdmin(CurrentUser currentUser) {
        if (currentUser == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        User actor = userRepository.findById(currentUser.userId())
            .filter(u -> u.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        if (!actor.isSystemAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "System administrator access required.");
        }
        return actor;
    }

    @Transactional(readOnly = true)
    public AdminOverview getOverview(CurrentUser currentUser) {
        requireSystemAdmin(currentUser);
        List<User> allUsers = userRepository.findAll().stream().filter(u -> u.getDeletedAt() == null).toList();
        long activeUsers = allUsers.stream().filter(u -> "ACTIVE".equalsIgnoreCase(u.getStatus())).count();
        long lockedUsers = allUsers.stream().filter(u -> !"ACTIVE".equalsIgnoreCase(u.getStatus())).count();
        long superAdmins = allUsers.stream().filter(u -> "SUPER_ADMIN".equals(u.getSystemRole())).count();
        long subAdmins = allUsers.stream().filter(u -> "SUB_ADMIN".equals(u.getSystemRole())).count();

        List<Family> allFamilies = familyRepository.findAll().stream().filter(f -> f.getDeletedAt() == null).toList();
        List<FinanceTransaction> allTxns = transactionRepository.findAll().stream().filter(t -> t.getDeletedAt() == null).toList();
        long totalGenealogies = genealogyRepository.findAll().stream().filter(g -> g.getDeletedAt() == null).count();
        long totalMemories = memoryRepository.findAll().stream().filter(m -> m.getDeletedAt() == null).count();

        Instant now = Instant.now();
        long activeSessions = sessionRepository.findAll().stream()
            .filter(s -> s.getRevokedAt() == null && s.getExpiresAt() != null && s.getExpiresAt().isAfter(now))
            .count();

        // Build 6-month trend for charts
        YearMonth currentYm = YearMonth.now(ZoneOffset.UTC);
        List<MonthlyTrendPoint> trend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = currentYm.minusMonths(i);
            Instant start = ym.atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
            Instant end = ym.plusMonths(1).atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
            long uCount = allUsers.stream()
                .filter(u -> u.getCreatedAt() != null && !u.getCreatedAt().isBefore(start) && u.getCreatedAt().isBefore(end))
                .count();
            long fCount = allFamilies.stream()
                .filter(f -> f.getCreatedAt() != null && !f.getCreatedAt().isBefore(start) && f.getCreatedAt().isBefore(end))
                .count();
            long tCount = allTxns.stream()
                .filter(t -> t.getCreatedAt() != null && !t.getCreatedAt().isBefore(start) && t.getCreatedAt().isBefore(end))
                .count();
            trend.add(new MonthlyTrendPoint(ym.toString(), uCount, fCount, tCount));
        }

        return new AdminOverview(
            allUsers.size(), activeUsers, lockedUsers, superAdmins, subAdmins,
            allFamilies.size(), totalGenealogies, totalMemories, allTxns.size(), activeSessions,
            trend
        );
    }

    @Transactional(readOnly = true)
    public PagedResult<AdminUserItem> listUsers(
        CurrentUser currentUser, String search, String status, String role, String sort, int page, int size
    ) {
        User actor = requireSystemAdmin(currentUser);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String st = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        String rl = role == null ? "" : role.trim().toUpperCase(Locale.ROOT);
        String sortKey = sort == null ? "NEWEST" : sort.trim().toUpperCase(Locale.ROOT);

        Comparator<User> cmp = switch (sortKey) {
            case "OLDEST" -> Comparator.comparing(User::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(User::getId);
            case "NAME_ASC" -> Comparator.comparing(u -> u.getFullName() == null ? "" : u.getFullName().toLowerCase(Locale.ROOT));
            case "LAST_LOGIN" -> Comparator.comparing(User::getLastLoginAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(User::getId, Comparator.reverseOrder());
            default -> Comparator.comparing(User::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(User::getId, Comparator.reverseOrder());
        };

        List<AdminUserItem> filtered = userRepository.findAll().stream()
            .filter(u -> u.getDeletedAt() == null)
            .filter(u -> st.isEmpty() || st.equalsIgnoreCase(u.getStatus()))
            .filter(u -> rl.isEmpty() || rl.equalsIgnoreCase(u.getSystemRole()))
            .filter(u -> q.isEmpty()
                || (u.getFullName() != null && u.getFullName().toLowerCase(Locale.ROOT).contains(q))
                || (u.getEmail() != null && u.getEmail().toLowerCase(Locale.ROOT).contains(q))
                || (u.getUsername() != null && u.getUsername().toLowerCase(Locale.ROOT).contains(q)))
            .sorted(cmp)
            .map(u -> toUserItem(actor, u))
            .toList();

        return paginate(filtered, safePage, safeSize);
    }

    @Transactional
    public AdminUserItem updateUserStatus(CurrentUser currentUser, Long targetUserId, String newStatus) {
        User actor = requireSystemAdmin(currentUser);
        if (Objects.equals(actor.getId(), targetUserId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot change your own account status.");
        }
        String normalized = newStatus == null ? "" : newStatus.trim().toUpperCase(Locale.ROOT);
        if (!"ACTIVE".equals(normalized) && !"LOCKED".equals(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or LOCKED.");
        }
        User target = userRepository.findById(targetUserId)
            .filter(u -> u.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        // Strictly forbid locking any admin account (SUPER_ADMIN or SUB_ADMIN)
        if ("LOCKED".equals(normalized) && target.isSystemAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator accounts cannot be locked.");
        }

        String oldStatus = target.getStatus();
        target.setStatus(normalized);
        if ("ACTIVE".equals(normalized)) {
            target.setLockedUntil(null);
            target.setFailedLoginAttempts(0);
        } else {
            // Immediately revoke all active sessions when locking a user
            Instant now = Instant.now();
            Long tid = target.getId();
            List<UserSession> sessions = sessionRepository.findAll().stream()
                .filter(s -> tid.equals(s.getUserId()) && s.getRevokedAt() == null)
                .toList();
            for (UserSession s : sessions) {
                s.setRevokedAt(now);
            }
            if (!sessions.isEmpty()) {
                sessionRepository.saveAll(sessions);
            }
        }
        target = userRepository.save(target);
        auditService.log(actor.getId(), "SYSTEM", 0L, "ADMIN_USER_STATUS_UPDATED", "USER", target.getId(), null, null, "SUCCESS", target.getEmail() + ": " + oldStatus + " -> " + normalized);
        return toUserItem(actor, target);
    }

    @Transactional
    public AdminUserItem updateUserAdminRole(CurrentUser currentUser, Long targetUserId, boolean systemAdmin) {
        User actor = requireSystemAdmin(currentUser);
        if (Objects.equals(actor.getId(), targetUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot change your own administrator role.");
        }
        User target = userRepository.findById(targetUserId)
            .filter(u -> u.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        // Primary SUPER_ADMINs are strictly immutable: nobody can demote or alter them
        if ("SUPER_ADMIN".equals(target.getSystemRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Primary administrator accounts cannot be demoted.");
        }

        // Only SUPER_ADMIN can demote a SUB_ADMIN; SUB_ADMIN peers cannot demote each other
        if (!systemAdmin && "SUB_ADMIN".equals(target.getSystemRole()) && !"SUPER_ADMIN".equals(actor.getSystemRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a Primary Administrator can demote a Sub-Administrator.");
        }

        String prev = target.getSystemRole();
        // New promotions only grant SUB_ADMIN (never create additional SUPER_ADMINs)
        target.setSystemRole(systemAdmin ? "SUB_ADMIN" : "USER");
        target = userRepository.save(target);
        auditService.log(actor.getId(), "SYSTEM", 0L, "ADMIN_ROLE_UPDATED", "USER", target.getId(), null, null, "SUCCESS", target.getEmail() + ": " + prev + " -> " + target.getSystemRole());
        return toUserItem(actor, target);
    }

    @Transactional(readOnly = true)
    public PagedResult<AdminFamilyItem> listFamilies(CurrentUser currentUser, String search, String sort, int page, int size) {
        requireSystemAdmin(currentUser);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String sortKey = sort == null ? "NEWEST" : sort.trim().toUpperCase(Locale.ROOT);

        List<AdminFamilyItem> items = new ArrayList<>(
            familyRepository.findAll().stream()
                .filter(f -> f.getDeletedAt() == null)
                .filter(f -> q.isEmpty() || (f.getName() != null && f.getName().toLowerCase(Locale.ROOT).contains(q)))
                .map(f -> new AdminFamilyItem(
                    f.getId(),
                    f.getName(),
                    f.getStatus(),
                    familyMemberRepository.countByFamilyIdAndStatus(f.getId(), "ACTIVE"),
                    f.getCreatedAt()
                ))
                .toList()
        );

        Comparator<AdminFamilyItem> cmp = switch (sortKey) {
            case "NAME_ASC" -> Comparator.comparing(f -> f.name().toLowerCase(Locale.ROOT));
            case "MEMBERS_DESC" -> Comparator.comparingLong(AdminFamilyItem::memberCount).reversed()
                .thenComparing(AdminFamilyItem::id, Comparator.reverseOrder());
            default -> Comparator.comparing(AdminFamilyItem::createdAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(AdminFamilyItem::id, Comparator.reverseOrder());
        };
        items.sort(cmp);
        return paginate(items, safePage, safeSize);
    }

    @Transactional(readOnly = true)
    public PagedResult<AdminGenealogyItem> listGenealogies(CurrentUser currentUser, String search, String sort, int page, int size) {
        requireSystemAdmin(currentUser);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String sortKey = sort == null ? "NEWEST" : sort.trim().toUpperCase(Locale.ROOT);

        List<AdminGenealogyItem> items = new ArrayList<>(
            genealogyRepository.findAll().stream()
                .filter(g -> g.getDeletedAt() == null)
                .filter(g -> q.isEmpty() || (g.getName() != null && g.getName().toLowerCase(Locale.ROOT).contains(q)))
                .map(g -> new AdminGenealogyItem(
                    g.getId(),
                    g.getName(),
                    g.getStatus(),
                    genealogyFamilyRepository.findAllByGenealogyIdAndStatus(g.getId(), "ACTIVE").size(),
                    g.getCreatedAt()
                ))
                .toList()
        );

        Comparator<AdminGenealogyItem> cmp = switch (sortKey) {
            case "NAME_ASC" -> Comparator.comparing(g -> g.name().toLowerCase(Locale.ROOT));
            case "FAMILIES_DESC" -> Comparator.comparingLong(AdminGenealogyItem::linkedFamilyCount).reversed()
                .thenComparing(AdminGenealogyItem::id, Comparator.reverseOrder());
            default -> Comparator.comparing(AdminGenealogyItem::createdAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(AdminGenealogyItem::id, Comparator.reverseOrder());
        };
        items.sort(cmp);
        return paginate(items, safePage, safeSize);
    }

    @Transactional(readOnly = true)
    public PagedResult<AdminAuditItem> listAuditLogs(CurrentUser currentUser, String search, String scope, int page, int size) {
        requireSystemAdmin(currentUser);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String filterAction = scope == null ? "" : scope.trim().toUpperCase(Locale.ROOT);

        // Strictly show ONLY System Admin actions (lock/unlock, promote/demote, admin-level actions)
        List<AuditLog> filtered = auditLogRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt", "id")).stream()
            .filter(a -> "SYSTEM".equalsIgnoreCase(a.getScopeType())
                || (a.getAction() != null && a.getAction().toUpperCase(Locale.ROOT).startsWith("ADMIN_")))
            .filter(a -> {
                if (filterAction.isEmpty() || "ALL".equals(filterAction) || "SYSTEM".equals(filterAction)) return true;
                String act = a.getAction() == null ? "" : a.getAction().toUpperCase(Locale.ROOT);
                if ("STATUS".equals(filterAction)) return act.contains("STATUS") || act.contains("LOCK");
                if ("ROLE".equals(filterAction)) return act.contains("ROLE") || act.contains("PROMOTE") || act.contains("DEMOTE");
                return act.contains(filterAction);
            })
            .toList();

        java.util.Set<Long> userIds = new java.util.HashSet<>();
        for (AuditLog a : filtered) {
            if (a.getActorUserId() != null) userIds.add(a.getActorUserId());
            if ("USER".equalsIgnoreCase(a.getEntityType()) && a.getEntityId() != null) userIds.add(a.getEntityId());
        }
        java.util.Map<Long, User> userMap = userIds.isEmpty()
            ? java.util.Map.of()
            : userRepository.findAllById(userIds).stream()
                .collect(java.util.stream.Collectors.toMap(User::getId, u -> u));

        List<AdminAuditItem> all = filtered.stream()
            .map((AuditLog a) -> {
                User actor = a.getActorUserId() != null ? userMap.get(a.getActorUserId()) : null;
                User target = ("USER".equalsIgnoreCase(a.getEntityType()) && a.getEntityId() != null)
                    ? userMap.get(a.getEntityId()) : null;
                String actorName = actor != null
                    ? (actor.getFullName() != null && !actor.getFullName().isBlank() ? actor.getFullName() : actor.getEmail())
                    : null;
                String targetLabel = target != null
                    ? ((target.getFullName() != null && !target.getFullName().isBlank() ? target.getFullName() : target.getEmail())
                        + " (" + target.getEmail() + ")")
                    : null;
                return new AdminAuditItem(
                    a.getId(), a.getActorUserId(), actorName, a.getScopeType(), a.getScopeId(),
                    a.getAction(), a.getEntityType(), a.getEntityId(), targetLabel, a.getResult(),
                    a.getReason(), a.getCreatedAt()
                );
            })
            .filter(item -> q.isEmpty()
                || (item.actorName() != null && item.actorName().toLowerCase(Locale.ROOT).contains(q))
                || (item.targetLabel() != null && item.targetLabel().toLowerCase(Locale.ROOT).contains(q))
                || (item.detail() != null && item.detail().toLowerCase(Locale.ROOT).contains(q)))
            .toList();
        return paginate(all, safePage, safeSize);
    }

    private AdminUserItem toUserItem(User actor, User u) {
        boolean isSelf = Objects.equals(actor.getId(), u.getId());
        boolean isTargetSuper = "SUPER_ADMIN".equals(u.getSystemRole());
        boolean isTargetSub = "SUB_ADMIN".equals(u.getSystemRole());
        boolean isActorSuper = "SUPER_ADMIN".equals(actor.getSystemRole());

        boolean canLock = !isSelf && !u.isSystemAdmin();
        boolean canPromote = !isSelf && !isTargetSuper && !isTargetSub;
        boolean canDemote = !isSelf && isTargetSub && isActorSuper;

        return new AdminUserItem(
            u.getId(), u.getEmail(), u.getUsername(), u.getFullName(),
            u.getStatus(), u.isSystemAdmin(), u.getSystemRole(), u.getEmailVerifiedAt() != null,
            u.getLastLoginAt(), u.getCreatedAt(),
            canLock, canPromote, canDemote
        );
    }

    private <T> PagedResult<T> paginate(List<T> all, int page, int size) {
        int totalPages = Math.max(1, (int) Math.ceil((double) all.size() / size));
        int clamped = Math.min(page, totalPages - 1);
        int from = clamped * size;
        int to = Math.min(from + size, all.size());
        List<T> slice = from >= all.size() ? List.of() : all.subList(from, to);
        return new PagedResult<>(slice, clamped, size, all.size(), totalPages);
    }
}
