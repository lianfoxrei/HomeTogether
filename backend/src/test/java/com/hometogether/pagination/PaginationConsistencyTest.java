package com.hometogether.pagination;

import com.hometogether.audit.controller.AuditLogController;
import com.hometogether.audit.entity.AuditLog;
import com.hometogether.audit.repository.AuditLogRepository;
import com.hometogether.auth.dto.SecurityDtos.PageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.notification.dto.NotificationDtos.NotificationItem;
import com.hometogether.notification.dto.NotificationDtos.NotificationListResponse;
import com.hometogether.notification.entity.Notification;
import com.hometogether.notification.repository.NotificationRepository;
import com.hometogether.notification.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;

/**
 * Verifies all 7 pagination consistency scenarios:
 * 1. Identical timestamps (deterministic tie-breaker by id DESC)
 * 2. Continuous page traversal without duplicates or omissions
 * 3. Concurrent insert between page fetches (keyset cursor prevents duplicates)
 * 4. Delete / mark-read between page fetches (keyset cursor prevents skipped rows)
 * 5. Timestamp update of an existing record
 * 6. Multi-user concurrent reads
 * 7. First page, last partial page, and empty page boundary handling
 */
@ExtendWith(MockitoExtension.class)
class PaginationConsistencyTest {

    @Mock private NotificationRepository notificationRepository;
    @Mock private AuditLogRepository auditLogRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private GenealogyRepository genealogyRepository;
    @Mock private GenealogyFamilyRepository genealogyFamilyRepository;

    private NotificationService notificationService;
    private AuditLogController auditLogController;
    private CopyOnWriteArrayList<Notification> store;
    private CopyOnWriteArrayList<AuditLog> auditStore;

    private static final Comparator<Notification> NOTIF_ORDER = Comparator
        .comparing(Notification::getCreatedAt, Comparator.reverseOrder())
        .thenComparing(Notification::getId, Comparator.reverseOrder());

    private static final Comparator<AuditLog> AUDIT_ORDER = Comparator
        .comparing(AuditLog::getCreatedAt, Comparator.reverseOrder())
        .thenComparing(AuditLog::getId, Comparator.reverseOrder());

    @BeforeEach
    void setUp() {
        store = new CopyOnWriteArrayList<>();
        auditStore = new CopyOnWriteArrayList<>();
        notificationService = new NotificationService(notificationRepository);
        auditLogController = new AuditLogController(
            auditLogRepository, familyMemberRepository, genealogyRepository, genealogyFamilyRepository
        );

        // Simulate deterministic SQL ORDER BY created_at DESC, id DESC + keyset cursor
        lenient().when(notificationRepository.countByUserIdAndReadFalse(anyLong())).thenAnswer(inv -> {
            long uid = inv.getArgument(0);
            return store.stream().filter(n -> n.getUserId().equals(uid) && !n.isRead()).count();
        });
        lenient().when(notificationRepository.findAllByUserIdOrderByCreatedAtDescIdDesc(anyLong(), any(Pageable.class)))
            .thenAnswer(inv -> {
                long uid = inv.getArgument(0);
                Pageable p = inv.getArgument(1);
                List<Notification> all = store.stream().filter(n -> n.getUserId().equals(uid)).sorted(NOTIF_ORDER).toList();
                return slicePage(all, p);
            });
        lenient().when(notificationRepository.findAllByUserIdAndReadFalseOrderByCreatedAtDescIdDesc(anyLong(), any(Pageable.class)))
            .thenAnswer(inv -> {
                long uid = inv.getArgument(0);
                Pageable p = inv.getArgument(1);
                List<Notification> all = store.stream().filter(n -> n.getUserId().equals(uid) && !n.isRead()).sorted(NOTIF_ORDER).toList();
                return slicePage(all, p);
            });
        lenient().when(notificationRepository.findAllByUserIdAfterCursor(anyLong(), any(Instant.class), anyLong(), any(Pageable.class)))
            .thenAnswer(inv -> {
                long uid = inv.getArgument(0);
                Instant cAt = inv.getArgument(1);
                long cId = inv.getArgument(2);
                Pageable p = inv.getArgument(3);
                return store.stream()
                    .filter(n -> n.getUserId().equals(uid))
                    .filter(n -> n.getCreatedAt().isBefore(cAt) || (n.getCreatedAt().equals(cAt) && n.getId() < cId))
                    .sorted(NOTIF_ORDER)
                    .limit(p.getPageSize())
                    .toList();
            });
        lenient().when(notificationRepository.findUnreadByUserIdAfterCursor(anyLong(), any(Instant.class), anyLong(), any(Pageable.class)))
            .thenAnswer(inv -> {
                long uid = inv.getArgument(0);
                Instant cAt = inv.getArgument(1);
                long cId = inv.getArgument(2);
                Pageable p = inv.getArgument(3);
                return store.stream()
                    .filter(n -> n.getUserId().equals(uid) && !n.isRead())
                    .filter(n -> n.getCreatedAt().isBefore(cAt) || (n.getCreatedAt().equals(cAt) && n.getId() < cId))
                    .sorted(NOTIF_ORDER)
                    .limit(p.getPageSize())
                    .toList();
            });

        FamilyMember activeMember = new FamilyMember();
        activeMember.setFamilyId(5L);
        activeMember.setUserId(1L);
        activeMember.setStatus("ACTIVE");
        lenient().when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(eq(5L), anyLong(), eq("ACTIVE")))
            .thenReturn(Optional.of(activeMember));
        lenient().when(auditLogRepository.findVisibleFamilyLogs(eq("FAMILY"), eq(5L), anyLong(), any(Pageable.class)))
            .thenAnswer(inv -> {
                Pageable p = inv.getArgument(3);
                List<AuditLog> all = auditStore.stream().sorted(AUDIT_ORDER).toList();
                return slicePage(all, p);
            });
        lenient().when(auditLogRepository.findVisibleFamilyLogsAfterCursor(eq("FAMILY"), eq(5L), anyLong(), any(Instant.class), anyLong(), any(Pageable.class)))
            .thenAnswer(inv -> {
                Instant cAt = inv.getArgument(3);
                long cId = inv.getArgument(4);
                Pageable p = inv.getArgument(5);
                return auditStore.stream()
                    .filter(a -> a.getCreatedAt().isBefore(cAt) || (a.getCreatedAt().equals(cAt) && a.getId() < cId))
                    .sorted(AUDIT_ORDER)
                    .limit(p.getPageSize())
                    .toList();
            });
    }

    @Test
    void case1And2_identicalTimestamps_traversesAllPagesWithoutDuplicatesOrMisses() {
        Instant sameTs = Instant.parse("2026-12-22T10:00:00Z");
        for (long id = 1; id <= 7; id++) {
            store.add(notif(id, 1L, sameTs, false));
        }

        CurrentUser user = new CurrentUser(1L, "u1@test.com", 10L);
        List<Long> seenIds = new ArrayList<>();
        NotificationListResponse first = notificationService.list(user, false, 0, 3, null, null);
        first.items().forEach(i -> seenIds.add(i.id()));

        NotificationItem last = first.items().get(first.items().size() - 1);
        while (true) {
            NotificationListResponse next = notificationService.list(user, false, 0, 3, last.createdAt(), last.id());
            if (next.items().isEmpty()) break;
            next.items().forEach(i -> seenIds.add(i.id()));
            last = next.items().get(next.items().size() - 1);
        }

        assertThat(seenIds).containsExactly(7L, 6L, 5L, 4L, 3L, 2L, 1L);
        assertThat(new HashSet<>(seenIds)).hasSize(7);
    }

    @Test
    void case3_newRecordInsertedMidPagination_keysetCursorHasNoDuplicates() {
        Instant base = Instant.parse("2026-12-22T10:00:00Z");
        for (long id = 1; id <= 6; id++) {
            auditStore.add(audit(id, base.plusSeconds(id)));
        }
        CurrentUser user = new CurrentUser(1L, "u1@test.com", 10L);

        PageResponse<AuditLogController.AuditLogItem> p1 = auditLogController.getFamilyAuditLogs(user, 5L, 0, 3, null, null, null);
        assertThat(p1.items()).extracting(AuditLogController.AuditLogItem::id).containsExactly(6L, 5L, 4L);

        // New log inserted at the top while user reads page 1
        auditStore.add(audit(7L, base.plusSeconds(10)));

        // Keyset cursor anchored at last item of page 1 (id=4) avoids repeating id=4!
        var last = p1.items().get(p1.items().size() - 1);
        PageResponse<AuditLogController.AuditLogItem> p2 = auditLogController.getFamilyAuditLogs(user, 5L, 0, 3, null, last.createdAt(), last.id());
        assertThat(p2.items()).extracting(AuditLogController.AuditLogItem::id).containsExactly(3L, 2L, 1L);
    }

    @Test
    void case4_recordDeletedOrMarkedReadMidPagination_keysetCursorSkipsNothing() {
        Instant base = Instant.parse("2026-12-22T10:00:00Z");
        for (long id = 1; id <= 6; id++) {
            store.add(notif(id, 1L, base.plusSeconds(id), false));
        }
        CurrentUser user = new CurrentUser(1L, "u1@test.com", 10L);

        NotificationListResponse p1 = notificationService.list(user, true, 0, 3, null, null);
        assertThat(p1.items()).extracting(NotificationItem::id).containsExactly(6L, 5L, 4L);

        // User marks item 6 as read (disappears from unreadOnly=true) before fetching page 2
        store.stream().filter(n -> n.getId().equals(6L)).findFirst().ifPresent(n -> n.setRead(true));

        // With keyset cursor anchored at item 4, item 3 is NOT skipped!
        NotificationItem last = p1.items().get(p1.items().size() - 1);
        NotificationListResponse p2 = notificationService.list(user, true, 0, 3, last.createdAt(), last.id());
        assertThat(p2.items()).extracting(NotificationItem::id).containsExactly(3L, 2L, 1L);
    }

    @Test
    void case5_timestampUpdated_orderingRemainsDeterministic() {
        Instant base = Instant.parse("2026-12-22T10:00:00Z");
        Notification n1 = notif(1L, 1L, base.plusSeconds(1), false);
        Notification n2 = notif(2L, 1L, base.plusSeconds(2), false);
        Notification n3 = notif(3L, 1L, base.plusSeconds(3), false);
        store.addAll(List.of(n1, n2, n3));

        // Update n1 timestamp to equal n3 -> tie-broken deterministically by id DESC (3 before 1)
        ReflectionTestUtils.setField(n1, "createdAt", base.plusSeconds(3));
        CurrentUser user = new CurrentUser(1L, "u1@test.com", 10L);
        NotificationListResponse page = notificationService.list(user, false, 0, 10, null, null);
        assertThat(page.items()).extracting(NotificationItem::id).containsExactly(3L, 1L, 2L);
    }

    @Test
    void case6_concurrentMultiUserPagination_isolatedAndConsistent() throws Exception {
        Instant ts = Instant.parse("2026-12-22T10:00:00Z");
        for (long uid = 1; uid <= 4; uid++) {
            for (long i = 1; i <= 5; i++) {
                store.add(notif(uid * 100 + i, uid, ts, false));
            }
        }

        ExecutorService pool = Executors.newFixedThreadPool(4);
        List<Future<Set<Long>>> futures = new ArrayList<>();
        for (long uid = 1; uid <= 4; uid++) {
            long finalUid = uid;
            futures.add(pool.submit(() -> {
                CurrentUser u = new CurrentUser(finalUid, "u" + finalUid + "@test.com", finalUid);
                Set<Long> collected = new HashSet<>();
                NotificationListResponse p1 = notificationService.list(u, false, 0, 2, null, null);
                p1.items().forEach(it -> collected.add(it.id()));
                NotificationItem last = p1.items().get(p1.items().size() - 1);
                while (true) {
                    NotificationListResponse next = notificationService.list(u, false, 0, 2, last.createdAt(), last.id());
                    if (next.items().isEmpty()) break;
                    next.items().forEach(it -> collected.add(it.id()));
                    last = next.items().get(next.items().size() - 1);
                }
                return collected;
            }));
        }
        pool.shutdown();

        for (int i = 0; i < 4; i++) {
            long uid = i + 1L;
            Set<Long> ids = futures.get(i).get();
            assertThat(ids).containsExactlyInAnyOrder(uid * 100 + 1, uid * 100 + 2, uid * 100 + 3, uid * 100 + 4, uid * 100 + 5);
        }
    }

    @Test
    void case7_firstLastAndEmptyPages_handledCleanly() {
        Instant ts = Instant.parse("2026-12-22T10:00:00Z");
        store.add(notif(1L, 1L, ts, false));
        store.add(notif(2L, 1L, ts, false));
        store.add(notif(3L, 1L, ts, false));
        CurrentUser user = new CurrentUser(1L, "u1@test.com", 10L);

        NotificationListResponse first = notificationService.list(user, false, 0, 2, null, null);
        NotificationListResponse last = notificationService.list(user, false, 1, 2, null, null);
        NotificationListResponse empty = notificationService.list(user, false, 5, 2, null, null);

        assertThat(first.items()).extracting(NotificationItem::id).containsExactly(3L, 2L);
        assertThat(last.items()).extracting(NotificationItem::id).containsExactly(1L);
        assertThat(empty.items()).isEmpty();
        assertThat(empty.totalElements()).isEqualTo(3);
    }

    private static <T> PageImpl<T> slicePage(List<T> all, Pageable p) {
        int start = (int) p.getOffset();
        int end = Math.min(start + p.getPageSize(), all.size());
        List<T> content = start >= all.size() ? List.of() : all.subList(start, end);
        return new PageImpl<>(content, p, all.size());
    }

    private static Notification notif(Long id, Long userId, Instant createdAt, boolean read) {
        Notification n = new Notification();
        ReflectionTestUtils.setField(n, "id", id);
        n.setUserId(userId);
        n.setTitle("N" + id);
        n.setContent("C" + id);
        n.setType("INFO");
        n.setRead(read);
        ReflectionTestUtils.setField(n, "createdAt", createdAt);
        return n;
    }

    private static AuditLog audit(Long id, Instant createdAt) {
        AuditLog a = new AuditLog();
        ReflectionTestUtils.setField(a, "id", id);
        a.setActorUserId(1L);
        a.setScopeType("FAMILY");
        a.setScopeId(5L);
        a.setAction("FINANCE_TRANSACTION_CREATED");
        a.setEntityType("FINANCE_TRANSACTION");
        a.setEntityId(id);
        a.setResult("SUCCESS");
        ReflectionTestUtils.setField(a, "createdAt", createdAt);
        return a;
    }
}
