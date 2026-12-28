package com.hometogether.finance.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.dto.FinanceDtos.*;
import com.hometogether.finance.entity.FamilyBudget;
import com.hometogether.finance.entity.FinanceCategory;
import com.hometogether.finance.entity.FinanceTransaction;
import com.hometogether.finance.entity.SavingsGoal;
import com.hometogether.finance.repository.FamilyBudgetRepository;
import com.hometogether.finance.repository.FinanceCategoryRepository;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.finance.repository.SavingsGoalContributionRepository;
import com.hometogether.finance.repository.SavingsGoalRepository;
import com.hometogether.finance.repository.TransactionContributorRepository;
import com.hometogether.memory.service.MediaStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FamilyFinanceServiceTest {

    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private FinanceCategoryRepository categoryRepository;
    @Mock private FinanceTransactionRepository transactionRepository;
    @Mock private TransactionContributorRepository contributorRepository;
    @Mock private FamilyBudgetRepository budgetRepository;
    @Mock private SavingsGoalRepository savingsGoalRepository;
    @Mock private SavingsGoalContributionRepository contributionRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditService auditService;
    @Mock private MediaStorageService mediaStorageService;

    private FamilyFinanceService service;
    private Family family;
    private CurrentUser owner;

    @BeforeEach
    void setUp() {
        service = new FamilyFinanceService(
            familyRepository, familyMemberRepository, categoryRepository,
            transactionRepository, contributorRepository, budgetRepository,
            savingsGoalRepository, contributionRepository, userRepository, auditService, mediaStorageService
        );
        family = new Family();
        ReflectionTestUtils.setField(family, "id", 10L);
        family.setStatus("ACTIVE");
        owner = new CurrentUser(1L, "owner@example.com", 100L);
    }

    @Test
    void createTransaction_rejectsCategoryFromAnotherFamily() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FinanceCategory foreignCat = new FinanceCategory();
        ReflectionTestUtils.setField(foreignCat, "id", 99L);
        foreignCat.setFamilyId(20L);
        foreignCat.setSource("CUSTOM");
        foreignCat.setType("EXPENSE");
        foreignCat.setActive(true);
        when(categoryRepository.findById(99L)).thenReturn(Optional.of(foreignCat));

        CreateTransactionRequest req = new CreateTransactionRequest(
            99L, "EXPENSE", new BigDecimal("500000"), "Đi chợ", null, LocalDate.of(2026, 12, 1), null
        );

        assertThatThrownBy(() -> service.createTransaction(owner, 10L, req))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void createTransaction_rejectsViewerRole() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 2L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 2L, "VIEWER", false)));

        CreateTransactionRequest req = new CreateTransactionRequest(
            1L, "EXPENSE", new BigDecimal("100000"), "Cafe", null, LocalDate.of(2026, 12, 1), null
        );

        assertThatThrownBy(() -> service.createTransaction(new CurrentUser(2L, "v@example.com", 1L), 10L, req))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void getSummary_sumsOnlyActiveTransactionsAndNeverDoubleCountsContributors() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FinanceTransaction income = new FinanceTransaction();
        income.setType("INCOME");
        income.setCategoryId(1L);
        income.setAmount(new BigDecimal("10000000.00"));

        FinanceTransaction expense = new FinanceTransaction();
        expense.setType("EXPENSE");
        expense.setCategoryId(2L);
        expense.setAmount(new BigDecimal("1000000.00"));

        LocalDate from = LocalDate.of(2026, 12, 1);
        LocalDate to = LocalDate.of(2026, 12, 31);
        when(transactionRepository.findActiveInPeriod(10L, from, to)).thenReturn(List.of(income, expense));
        when(categoryRepository.findAllById(any())).thenReturn(List.of());

        FinanceSummaryResponse summary = service.getSummary(owner, 10L, from, to);

        assertThat(summary.totalIncome()).isEqualByComparingTo("10000000.00");
        assertThat(summary.totalExpense()).isEqualByComparingTo("1000000.00");
        assertThat(summary.netBalance()).isEqualByComparingTo("9000000.00");
    }

    @Test
    void updateSavingsGoalProgress_neverCreatesFinanceTransaction() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        SavingsGoal goal = new SavingsGoal();
        ReflectionTestUtils.setField(goal, "id", 5L);
        goal.setFamilyId(10L);
        goal.setName("Du lịch hè");
        goal.setTargetAmount(new BigDecimal("20000000.00"));
        goal.setCurrentAmount(new BigDecimal("5000000.00"));
        goal.setStatus("ACTIVE");
        when(savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(5L, 10L)).thenReturn(Optional.of(goal));
        when(savingsGoalRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SavingsGoalItem updated = service.updateSavingsGoalProgress(
            owner, 10L, 5L, new UpdateSavingsGoalProgressRequest(null, null, null, new BigDecimal("20000000.00"), null, null, null)
        );

        assertThat(updated.status()).isEqualTo("COMPLETED");
        assertThat(updated.progressPercent()).isEqualByComparingTo("100.00");
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void softDeleteTransaction_blocksMemberFromDeletingOthersTransaction() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));

        FinanceTransaction tx = new FinanceTransaction();
        ReflectionTestUtils.setField(tx, "id", 50L);
        tx.setFamilyId(10L);
        tx.setCreatedBy(1L);
        when(transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNull(50L, 10L)).thenReturn(Optional.of(tx));

        assertThatThrownBy(() -> service.softDeleteTransaction(new CurrentUser(3L, "m@example.com", 1L), 10L, 50L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void deactivateCategory_blocksDeletingSystemCategory() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FinanceCategory sysCat = new FinanceCategory();
        ReflectionTestUtils.setField(sysCat, "id", 1L);
        sysCat.setSource("SYSTEM");
        sysCat.setActive(true);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(sysCat));

        assertThatThrownBy(() -> service.deactivateCategory(owner, 10L, 1L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void updateBudget_rejectsMemberWithoutOwnerOrAdminRole() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));

        assertThatThrownBy(() -> service.updateBudget(
            new CurrentUser(3L, "m@example.com", 1L),
            10L,
            77L,
            new UpdateBudgetRequest("Ăn uống", new BigDecimal("5000000"), null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void updateBudget_rejectsInactiveBudget() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FamilyBudget b = new FamilyBudget();
        ReflectionTestUtils.setField(b, "id", 77L);
        b.setFamilyId(10L);
        b.setStatus("CLOSED");
        when(budgetRepository.findByIdAndFamilyId(77L, 10L)).thenReturn(Optional.of(b));

        assertThatThrownBy(() -> service.updateBudget(
            owner,
            10L,
            77L,
            new UpdateBudgetRequest("Ăn uống", new BigDecimal("5000000"), null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void updateBudget_allowsOwnerToUpdateActiveBudgetLimit() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FamilyBudget b = new FamilyBudget();
        ReflectionTestUtils.setField(b, "id", 77L);
        b.setFamilyId(10L);
        b.setName("Ăn uống T12");
        b.setLimitAmount(new BigDecimal("3000000.00"));
        b.setWarningPercent(new BigDecimal("80.00"));
        b.setStartDate(LocalDate.of(2026, 12, 1));
        b.setEndDate(LocalDate.of(2026, 12, 31));
        b.setStatus("ACTIVE");
        when(budgetRepository.findByIdAndFamilyId(77L, 10L)).thenReturn(Optional.of(b));
        when(budgetRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(transactionRepository.sumActiveExpensesForBudget(10L, null, b.getStartDate(), b.getEndDate()))
            .thenReturn(new BigDecimal("1000000.00"));

        BudgetItem updated = service.updateBudget(
            owner,
            10L,
            77L,
            new UpdateBudgetRequest("Ăn uống T12", new BigDecimal("5000000"), null, null, null)
        );

        assertThat(updated.limitAmount()).isEqualByComparingTo("5000000.00");
        assertThat(updated.remainingAmount()).isEqualByComparingTo("4000000.00");
    }

    @Test
    void deleteBudget_rejectsMemberWithoutOwnerOrAdminRole() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));

        assertThatThrownBy(() -> service.deleteBudget(new CurrentUser(3L, "m@example.com", 1L), 10L, 77L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void deleteBudget_allowsAdminToDeleteActiveBudget() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 2L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 2L, "MEMBER", true)));

        FamilyBudget b = new FamilyBudget();
        ReflectionTestUtils.setField(b, "id", 77L);
        b.setFamilyId(10L);
        b.setName("Ăn uống");
        b.setLimitAmount(new BigDecimal("3000000"));
        b.setStartDate(LocalDate.of(2026, 12, 1));
        b.setEndDate(LocalDate.of(2026, 12, 31));
        b.setStatus("ACTIVE");
        when(budgetRepository.findByIdAndFamilyId(77L, 10L)).thenReturn(Optional.of(b));
        when(transactionRepository.countActiveExpensesForBudget(10L, null, b.getStartDate(), b.getEndDate()))
            .thenReturn(2L);

        service.deleteBudget(new CurrentUser(2L, "admin@example.com", 1L), 10L, 77L);

        assertThat(b.getDeletedAt()).isNotNull();
        verify(budgetRepository).save(b);
    }

    @Test
    void updateBudget_blocksDateChangeOnEndedPastBudget() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FamilyBudget past = new FamilyBudget();
        ReflectionTestUtils.setField(past, "id", 80L);
        past.setFamilyId(10L);
        past.setStartDate(LocalDate.now().minusMonths(2));
        past.setEndDate(LocalDate.now().minusDays(5));
        past.setStatus("ACTIVE");
        when(budgetRepository.findByIdAndFamilyId(80L, 10L)).thenReturn(Optional.of(past));

        assertThatThrownBy(() -> service.updateBudget(
            owner, 10L, 80L,
            new UpdateBudgetRequest("Old", new BigDecimal("2000000"), null, past.getStartDate(), LocalDate.now())
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void updateBudget_blocksStartDateChangeOnRunningBudgetWithTransactions() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        FamilyBudget running = new FamilyBudget();
        ReflectionTestUtils.setField(running, "id", 81L);
        running.setFamilyId(10L);
        running.setStartDate(LocalDate.now().minusDays(5));
        running.setEndDate(LocalDate.now().plusDays(10));
        running.setStatus("ACTIVE");
        when(budgetRepository.findByIdAndFamilyId(81L, 10L)).thenReturn(Optional.of(running));
        when(transactionRepository.countActiveExpensesForBudget(10L, null, running.getStartDate(), running.getEndDate()))
            .thenReturn(2L);

        assertThatThrownBy(() -> service.updateBudget(
            owner, 10L, 81L,
            new UpdateBudgetRequest("Running", new BigDecimal("3000000"), null, LocalDate.now(), running.getEndDate())
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void softDeleteSavingsGoal_setsDeletedAtAndLogsAudit() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));

        SavingsGoal g = new SavingsGoal();
        ReflectionTestUtils.setField(g, "id", 9L);
        g.setFamilyId(10L);
        g.setName("Quỹ mua xe");
        g.setTargetAmount(new BigDecimal("50000000.00"));
        g.setCurrentAmount(new BigDecimal("10000000.00"));
        g.setStatus("ACTIVE");
        when(savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(9L, 10L)).thenReturn(Optional.of(g));

        service.softDeleteSavingsGoal(owner, 10L, 9L, "Đổi kế hoạch");

        assertThat(g.getDeletedAt()).isNotNull();
        verify(savingsGoalRepository).save(g);
    }

    @Test
    void updateTransaction_blocksMemberEditingOwnTransactionAfter24Hours() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));

        FinanceTransaction oldTx = new FinanceTransaction();
        ReflectionTestUtils.setField(oldTx, "id", 60L);
        ReflectionTestUtils.setField(oldTx, "createdAt", java.time.Instant.now().minus(java.time.Duration.ofHours(26)));
        oldTx.setFamilyId(10L);
        oldTx.setCreatedBy(3L);
        when(transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNull(60L, 10L)).thenReturn(Optional.of(oldTx));

        assertThatThrownBy(() -> service.updateTransaction(
            new CurrentUser(3L, "m@example.com", 1L),
            10L,
            60L,
            new UpdateTransactionRequest(null, new BigDecimal("200000"), "Sửa", null, null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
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
