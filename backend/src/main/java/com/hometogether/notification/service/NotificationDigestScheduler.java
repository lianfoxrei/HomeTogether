package com.hometogether.notification.service;

import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.calendar.entity.FamilyEvent;
import com.hometogether.calendar.repository.FamilyEventRepository;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.entity.FamilyBudget;
import com.hometogether.finance.entity.SavingsGoal;
import com.hometogether.finance.repository.FamilyBudgetRepository;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.finance.repository.SavingsGoalRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyTrashItem;
import com.hometogether.genealogy.entity.GenealogyVote;
import com.hometogether.genealogy.entity.GenealogyVoteElectorate;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyTrashItemRepository;
import com.hometogether.genealogy.repository.GenealogyVoteBallotRepository;
import com.hometogether.genealogy.repository.GenealogyVoteElectorateRepository;
import com.hometogether.genealogy.repository.GenealogyVoteRepository;
import com.hometogether.notification.service.NotificationEmailService.DigestCalendarItem;
import com.hometogether.task.entity.FamilyTask;
import com.hometogether.task.repository.FamilyTaskRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class NotificationDigestScheduler {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FamilyEventRepository familyEventRepository;
    private final FamilyBudgetRepository familyBudgetRepository;
    private final FinanceTransactionRepository financeTransactionRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final GenealogyRepository genealogyRepository;
    private final GenealogyVoteRepository genealogyVoteRepository;
    private final GenealogyVoteElectorateRepository electorateRepository;
    private final GenealogyVoteBallotRepository ballotRepository;
    private final GenealogyTrashItemRepository genealogyTrashItemRepository;
    private final UserRepository userRepository;
    private final FamilyTaskRepository familyTaskRepository;
    private final NotificationService notificationService;
    private final NotificationEmailService notificationEmailService;

    public NotificationDigestScheduler(
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        FamilyEventRepository familyEventRepository,
        FamilyBudgetRepository familyBudgetRepository,
        FinanceTransactionRepository financeTransactionRepository,
        SavingsGoalRepository savingsGoalRepository,
        GenealogyRepository genealogyRepository,
        GenealogyVoteRepository genealogyVoteRepository,
        GenealogyVoteElectorateRepository electorateRepository,
        GenealogyVoteBallotRepository ballotRepository,
        GenealogyTrashItemRepository genealogyTrashItemRepository,
        UserRepository userRepository,
        FamilyTaskRepository familyTaskRepository,
        NotificationService notificationService,
        NotificationEmailService notificationEmailService
    ) {
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.familyEventRepository = familyEventRepository;
        this.familyBudgetRepository = familyBudgetRepository;
        this.financeTransactionRepository = financeTransactionRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.genealogyRepository = genealogyRepository;
        this.genealogyVoteRepository = genealogyVoteRepository;
        this.electorateRepository = electorateRepository;
        this.ballotRepository = ballotRepository;
        this.genealogyTrashItemRepository = genealogyTrashItemRepository;
        this.userRepository = userRepository;
        this.familyTaskRepository = familyTaskRepository;
        this.notificationService = notificationService;
        this.notificationEmailService = notificationEmailService;
    }

    /**
     * Runs daily at 07:00 Asia/Ho_Chi_Minh:
     * - Events (birthdays/anniversaries/family events): 3 days before & morning of event day
     * - Finance budgets ending in 1-2 days & month-end budget planning reminder (1-2 days before month end)
     * - Genealogy open votes expiring within 24h (only representatives who haven't voted yet)
     * - 30-day Trash items expiring in 3-5 days (In-App warning)
     * Groups all email reminders per user into ONE daily digest email with .ics attachment + Google Calendar buttons.
     */
    @Scheduled(cron = "0 0 7 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void runDailyDigest() {
        LocalDate today = LocalDate.now(VN_ZONE);
        Instant now = Instant.now();
        Instant dedup20h = now.minus(20, ChronoUnit.HOURS);
        Map<Long, List<DigestCalendarItem>> digestByUser = new LinkedHashMap<>();
        Map<Long, List<DigestCalendarItem>> taskDigestByUser = new LinkedHashMap<>();

        purgeExpiredSevenDayTrash(now);
        collectFamilyEventReminders(today, dedup20h, digestByUser);
        collectMemberBirthdayReminders(today, dedup20h, digestByUser);
        collectFinanceReminders(today, dedup20h, digestByUser);
        collectVoteDeadlineReminders(now, dedup20h, digestByUser);
        collectGroupedTaskReminders(today, dedup20h, taskDigestByUser);
        collectTrashExpiryWarnings(now);

        java.util.Set<Long> allRecipientIds = new java.util.LinkedHashSet<>();
        allRecipientIds.addAll(digestByUser.keySet());
        allRecipientIds.addAll(taskDigestByUser.keySet());

        for (Long userId : allRecipientIds) {
            userRepository.findById(userId).ifPresent(user -> {
                if (user.getDeletedAt() != null) return;
                List<DigestCalendarItem> combined = new ArrayList<>();
                if (user.isEmailScheduleRemindersEnabled()) {
                    combined.addAll(digestByUser.getOrDefault(userId, List.of()));
                }
                if (user.isEmailTaskRemindersEnabled()) {
                    combined.addAll(taskDigestByUser.getOrDefault(userId, List.of()));
                }
                if (!combined.isEmpty()) {
                    notificationEmailService.sendScheduleDigestEmail(
                        user.getEmail(),
                        user.getFullName(),
                        combined
                    );
                }
            });
        }
    }

    private void purgeExpiredSevenDayTrash(Instant now) {
        Instant cutoff = now.minus(30, ChronoUnit.DAYS);
        familyTaskRepository.deleteAllByDeletedAtBefore(cutoff);
        familyBudgetRepository.deleteAllByDeletedAtBefore(cutoff);
        financeTransactionRepository.deleteAllByDeletedAtBefore(cutoff);
        familyEventRepository.deleteAllByDeletedAtBefore(cutoff);
        savingsGoalRepository.deleteAllByDeletedAtBefore(cutoff);
    }

    /**
     * Groups overdue, due-today, and important tasks into ONE single digest notification + email item per user.
     */
    private void collectGroupedTaskReminders(LocalDate today, Instant dedupSince, Map<Long, List<DigestCalendarItem>> taskDigest) {
        List<FamilyTask> activeTasks = familyTaskRepository.findAllByDeletedAtIsNullAndStatusIn(List.of("TODO", "IN_PROGRESS"));
        if (activeTasks.isEmpty()) return;

        Instant todayStart = today.atStartOfDay(VN_ZONE).toInstant();
        Instant todayEnd = today.plusDays(1).atStartOfDay(VN_ZONE).toInstant().minusMillis(1);

        Map<Long, List<String>> overdueByUser = new LinkedHashMap<>();
        Map<Long, List<String>> dueTodayByUser = new LinkedHashMap<>();
        Map<Long, List<String>> importantByUser = new LinkedHashMap<>();

        for (FamilyTask t : activeTasks) {
            boolean isOverdue = t.getDueAt() != null && t.getDueAt().isBefore(todayStart);
            boolean isDueToday = t.getDueAt() != null && !t.getDueAt().isBefore(todayStart) && !t.getDueAt().isAfter(todayEnd);
            boolean isImportant = t.isImportant() || "URGENT".equals(t.getPriority());
            if (!isOverdue && !isDueToday && !isImportant) continue;

            List<Long> targetUserIds = extractTaskAssigneeIds(t);
            if (targetUserIds.isEmpty()) {
                targetUserIds = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(t.getFamilyId(), "ACTIVE")
                    .stream().map(FamilyMember::getUserId).toList();
            }

            for (Long uid : targetUserIds) {
                if (isOverdue) overdueByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(t.getTitle());
                else if (isDueToday) dueTodayByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(t.getTitle());
                else importantByUser.computeIfAbsent(uid, k -> new ArrayList<>()).add(t.getTitle());
            }
        }

        java.util.Set<Long> usersToNotify = new java.util.LinkedHashSet<>();
        usersToNotify.addAll(overdueByUser.keySet());
        usersToNotify.addAll(dueTodayByUser.keySet());
        usersToNotify.addAll(importantByUser.keySet());

        Instant morningSlot = today.atTime(8, 0).atZone(VN_ZONE).toInstant();
        for (Long uid : usersToNotify) {
            List<String> overdue = overdueByUser.getOrDefault(uid, List.of());
            List<String> dueToday = dueTodayByUser.getOrDefault(uid, List.of());
            List<String> important = importantByUser.getOrDefault(uid, List.of());
            int total = overdue.size() + dueToday.size() + important.size();
            if (total == 0) continue;

            List<String> parts = new ArrayList<>();
            if (!overdue.isEmpty()) parts.add(overdue.size() + " việc quá hạn (" + String.join(", ", overdue.stream().limit(3).toList()) + ")");
            if (!dueToday.isEmpty()) parts.add(dueToday.size() + " việc đến hạn hôm nay (" + String.join(", ", dueToday.stream().limit(3).toList()) + ")");
            if (!important.isEmpty()) parts.add(important.size() + " việc quan trọng (" + String.join(", ", important.stream().limit(3).toList()) + ")");

            String title = "Tổng hợp " + total + " công việc cần chú ý";
            String desc = String.join(" · ", parts);

            boolean created = notificationService.createIfNotRecent(
                uid,
                "TASK_DAILY_DIGEST",
                title,
                desc,
                "TASKS",
                uid,
                dedupSince
            );
            if (created) {
                taskDigest.computeIfAbsent(uid, k -> new ArrayList<>()).add(
                    new DigestCalendarItem(
                        "Công việc gia đình · Cần chú ý",
                        title,
                        desc,
                        morningSlot,
                        morningSlot.plusSeconds(3600),
                        null
                    )
                );
            }
        }
    }

    private void collectFamilyEventReminders(LocalDate today, Instant dedupSince, Map<Long, List<DigestCalendarItem>> digest) {
        LocalDate in3Days = today.plusDays(3);
        processEventsOnDay(today, "Hôm nay", "EVENT_REMINDER_TODAY", dedupSince, digest);
        processEventsOnDay(in3Days, "Còn 3 ngày", "EVENT_REMINDER_3D", dedupSince, digest);
    }

    private void processEventsOnDay(
        LocalDate targetDay,
        String badge,
        String notifType,
        Instant dedupSince,
        Map<Long, List<DigestCalendarItem>> digest
    ) {
        Instant dayStart = targetDay.atStartOfDay(VN_ZONE).toInstant();
        Instant dayEnd = targetDay.plusDays(1).atStartOfDay(VN_ZONE).toInstant().minusMillis(1);
        List<FamilyEvent> events = familyEventRepository.findAllByDeletedAtIsNullAndStatusAndStartAtBetween("ACTIVE", dayStart, dayEnd);
        for (FamilyEvent ev : events) {
            List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(ev.getFamilyId(), "ACTIVE");
            String desc = ev.getDescription() != null && !ev.getDescription().isBlank()
                ? ev.getDescription()
                : ("Sự kiện gia đình vào ngày " + targetDay);
            DigestCalendarItem item = new DigestCalendarItem(
                "Lịch gia đình · " + badge,
                ev.getTitle(),
                desc,
                ev.getStartAt(),
                ev.getEndAt(),
                ev.getLocation()
            );
            for (FamilyMember m : members) {
                boolean created = notificationService.createIfNotRecent(
                    m.getUserId(),
                    notifType,
                    badge + ": " + ev.getTitle(),
                    desc,
                    "CALENDAR",
                    ev.getId(),
                    dedupSince
                );
                if (created) {
                    digest.computeIfAbsent(m.getUserId(), k -> new ArrayList<>()).add(item);
                }
            }
        }
    }

    private void collectMemberBirthdayReminders(LocalDate today, Instant dedupSince, Map<Long, List<DigestCalendarItem>> digest) {
        processBirthdaysOnDay(today, true, dedupSince, digest);
        processBirthdaysOnDay(today.plusDays(3), false, dedupSince, digest);
    }

    private void processBirthdaysOnDay(
        LocalDate targetDay,
        boolean isToday,
        Instant dedupSince,
        Map<Long, List<DigestCalendarItem>> digest
    ) {
        List<User> birthdayUsers = userRepository.findBirthdaysOnMonthDay(targetDay.getMonthValue(), targetDay.getDayOfMonth());
        if (birthdayUsers.isEmpty()) return;

        String notifType = isToday ? "BIRTHDAY_TODAY" : "BIRTHDAY_REMINDER_3D";
        String badge = isToday ? "Sinh nhật · Hôm nay" : "Sinh nhật · Còn 3 ngày";
        Instant startAt = targetDay.atTime(8, 0).atZone(VN_ZONE).toInstant();
        Instant endAt = startAt.plusSeconds(3600);

        for (User bUser : birthdayUsers) {
            List<FamilyMember> bMemberships = familyMemberRepository.findAllByUserIdAndStatus(bUser.getId(), "ACTIVE");
            if (bMemberships.isEmpty()) continue;

            String ageNote = "";
            if (!bUser.isHideBirthYear() && bUser.getDateOfBirth() != null) {
                int age = targetDay.getYear() - bUser.getDateOfBirth().getYear();
                if (age > 0) ageNote = " (tròn " + age + " tuổi)";
            }

            String title = isToday
                ? "Hôm nay là sinh nhật của " + bUser.getFullName() + " 🎂"
                : "Còn 3 ngày nữa đến sinh nhật của " + bUser.getFullName() + " 🎂";
            String desc = isToday
                ? "Đừng quên gửi lời chúc tốt đẹp nhất tới " + bUser.getFullName() + ageNote + " hôm nay!"
                : "Sinh nhật của " + bUser.getFullName() + ageNote + " vào ngày " + targetDay.getDayOfMonth() + "/" + targetDay.getMonthValue() + ". Chuẩn bị quà và bánh nhé!";

            DigestCalendarItem calItem = new DigestCalendarItem(badge, title, desc, startAt, endAt, null);

            for (FamilyMember bm : bMemberships) {
                List<FamilyMember> peers = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(bm.getFamilyId(), "ACTIVE");
                for (FamilyMember peer : peers) {
                    if (peer.getUserId().equals(bUser.getId())) continue;
                    boolean created = notificationService.createIfNotRecent(
                        peer.getUserId(),
                        notifType,
                        title,
                        desc,
                        "CALENDAR",
                        bUser.getId(),
                        dedupSince
                    );
                    if (created) {
                        digest.computeIfAbsent(peer.getUserId(), k -> new ArrayList<>()).add(calItem);
                    }
                }
            }
        }
    }

    private void collectFinanceReminders(LocalDate today, Instant dedupSince, Map<Long, List<DigestCalendarItem>> digest) {
        // 1. Budgets ending in 1-2 days
        List<FamilyBudget> endingBudgets = familyBudgetRepository.findAllByStatusAndEndDateBetween(
            "ACTIVE", today.plusDays(1), today.plusDays(2)
        );
        for (FamilyBudget b : endingBudgets) {
            List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(b.getFamilyId(), "ACTIVE");
            Instant startAt = b.getEndDate().atTime(9, 0).atZone(VN_ZONE).toInstant();
            DigestCalendarItem item = new DigestCalendarItem(
                "Tài chính · Sắp hết kỳ",
                "Chốt ngân sách: " + b.getName(),
                "Ngân sách \"" + b.getName() + "\" sẽ kết thúc vào ngày " + b.getEndDate() + ". Hãy kiểm tra chi tiêu và lập hạn mức kỳ mới.",
                startAt,
                startAt.plusSeconds(3600),
                null
            );
            for (FamilyMember m : members) {
                boolean created = notificationService.createIfNotRecent(
                    m.getUserId(),
                    "FINANCE_BUDGET_ENDING",
                    "Ngân sách sắp kết thúc kỳ",
                    item.description(),
                    "FINANCE_BUDGET",
                    b.getId(),
                    dedupSince
                );
                if (created) {
                    digest.computeIfAbsent(m.getUserId(), k -> new ArrayList<>()).add(item);
                }
            }
        }

        // 2. Month-end reminder (1-2 days before end of month)
        LocalDate endOfMonth = today.withDayOfMonth(today.lengthOfMonth());
        long daysLeft = ChronoUnit.DAYS.between(today, endOfMonth);
        if (daysLeft == 1 || daysLeft == 2) {
            Instant monthEndStart = endOfMonth.atTime(9, 0).atZone(VN_ZONE).toInstant();
            for (Family f : familyRepository.findAll()) {
                if (!"ACTIVE".equals(f.getStatus()) || f.getDeletedAt() != null) continue;
                List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(f.getId(), "ACTIVE");
                DigestCalendarItem item = new DigestCalendarItem(
                    "Tài chính · Cuối tháng",
                    "Chốt sổ & lập ngân sách tháng mới (" + f.getName() + ")",
                    "Sắp kết thúc tháng " + today.getMonthValue() + "/" + today.getYear() + ". Hãy đối soát giao dịch và tạo ngân sách cho tháng tới.",
                    monthEndStart,
                    monthEndStart.plusSeconds(3600),
                    null
                );
                Instant dedup5d = Instant.now().minus(5, ChronoUnit.DAYS);
                for (FamilyMember m : members) {
                    if (!m.isOwner() && !m.hasAdminPrivilege()) continue;
                    boolean created = notificationService.createIfNotRecent(
                        m.getUserId(),
                        "FINANCE_MONTH_END_REMINDER",
                        "Nhắc chốt sổ & tạo ngân sách tháng mới",
                        item.description(),
                        "FINANCE_BUDGET",
                        f.getId(),
                        dedup5d
                    );
                    if (created) {
                        digest.computeIfAbsent(m.getUserId(), k -> new ArrayList<>()).add(item);
                    }
                }
            }
        }
    }

    private void collectVoteDeadlineReminders(Instant now, Instant dedupSince, Map<Long, List<DigestCalendarItem>> digest) {
        List<GenealogyVote> expiringVotes = genealogyVoteRepository.findAllByStatusAndEndsAtBetween(
            "OPEN", now, now.plus(24, ChronoUnit.HOURS)
        );
        for (GenealogyVote vote : expiringVotes) {
            String gName = genealogyRepository.findById(vote.getGenealogyId()).map(Genealogy::getName).orElse("Gia phả");
            List<GenealogyVoteElectorate> electorates = electorateRepository.findAllByVoteId(vote.getId());
            for (GenealogyVoteElectorate e : electorates) {
                if (!"ACTIVE".equals(e.getLinkStatus())) continue;
                if (ballotRepository.existsByVoteIdAndFamilyId(vote.getId(), e.getFamilyId())) continue;

                String voteLabel = "DELETE_GENEALOGY".equals(vote.getVoteType()) ? "Xóa gia phả"
                    : "DELETE_BRANCH".equals(vote.getVoteType()) ? "Xóa nhánh gia phả"
                    : "OWNER_SUCCESSION".equals(vote.getVoteType()) ? "Chuyển giao quyền Chủ gia phả"
                    : vote.getVoteType();
                String desc = "Cuộc biểu quyết \"" + voteLabel + "\" tại gia phả \"" + gName
                    + "\" sẽ đóng trong vòng 24 giờ tới. Gia đình bạn chưa bỏ phiếu.";
                boolean created = notificationService.createIfNotRecent(
                    e.getRepresentativeUserId(),
                    "GENEALOGY_VOTE_REMINDER_24H",
                    "Nhắc bỏ phiếu gia phả (còn <24h)",
                    desc,
                    "GENEALOGY",
                    vote.getGenealogyId(),
                    dedupSince
                );
                if (created) {
                    digest.computeIfAbsent(e.getRepresentativeUserId(), k -> new ArrayList<>()).add(
                        new DigestCalendarItem(
                            "Gia phả · Hạn chót 24h",
                            "Hạn bỏ phiếu: " + voteLabel,
                            desc,
                            vote.getEndsAt().minus(1, ChronoUnit.HOURS),
                            vote.getEndsAt(),
                            null
                        )
                    );
                }
            }
        }
    }

    private void collectTrashExpiryWarnings(Instant now) {
        Instant dedup3d = now.minus(3, ChronoUnit.DAYS);
        // 1. Genealogy trash items expiring in 3-5 days
        List<GenealogyTrashItem> expiringTrash = genealogyTrashItemRepository
            .findAllByRestoredAtIsNullAndPermanentlyDeletedAtIsNullAndExpiresAtBetween(
                now.plus(2, ChronoUnit.DAYS),
                now.plus(5, ChronoUnit.DAYS)
            );
        for (GenealogyTrashItem item : expiringTrash) {
            long daysLeft = Math.max(1, ChronoUnit.DAYS.between(now, item.getExpiresAt()));
            notificationService.createIfNotRecent(
                item.getDeletedBy(),
                "TRASH_EXPIRING_SOON",
                "Dữ liệu thùng rác sắp bị xóa vĩnh viễn",
                "Một mục gia phả trong Thùng rác sẽ bị xóa vĩnh viễn sau " + daysLeft + " ngày. Bạn có thể khôi phục trước khi hết hạn.",
                "GENEALOGY",
                item.getGenealogyId(),
                dedup3d
            );
        }

        // 2. Soft-deleted SavingsGoals expiring in 3-5 days (30-day retention -> deletedAt between 25 and 27 days ago)
        List<SavingsGoal> expiringGoals = savingsGoalRepository.findAllByDeletedAtBetween(
            now.minus(27, ChronoUnit.DAYS),
            now.minus(25, ChronoUnit.DAYS)
        );
        for (SavingsGoal g : expiringGoals) {
            List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(g.getFamilyId(), "ACTIVE");
            for (FamilyMember m : members) {
                if (!m.isOwner() && !m.hasAdminPrivilege()) continue;
                notificationService.createIfNotRecent(
                    m.getUserId(),
                    "TRASH_EXPIRING_SOON",
                    "Mục tiêu tiết kiệm trong thùng rác sắp bị xóa",
                    "Mục tiêu \"" + g.getName() + "\" trong thùng rác sẽ bị xóa vĩnh viễn sau vài ngày tới. Khôi phục ngay nếu cần giữ lại.",
                    "SAVINGS_GOAL",
                    g.getId(),
                    dedup3d
                );
            }
        }
    }

    private List<Long> extractTaskAssigneeIds(FamilyTask t) {
        java.util.LinkedHashSet<Long> ids = new java.util.LinkedHashSet<>();
        String json = t.getAssigneeIdsJson();
        if (json != null && !json.isBlank()) {
            String stripped = json.replace("[", "").replace("]", "").trim();
            if (!stripped.isEmpty()) {
                for (String part : stripped.split(",")) {
                    try {
                        long id = Long.parseLong(part.trim());
                        if (id > 0) ids.add(id);
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        if (t.getAssignedTo() != null && t.getAssignedTo() > 0) {
            ids.add(t.getAssignedTo());
        }
        return new ArrayList<>(ids);
    }
}
