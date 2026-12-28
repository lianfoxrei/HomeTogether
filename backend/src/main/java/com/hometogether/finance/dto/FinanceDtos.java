package com.hometogether.finance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class FinanceDtos {

    private FinanceDtos() {}

    public record CreateCategoryRequest(
        @NotBlank @Size(min = 1, max = 100) String name,
        @NotBlank String type,
        @Size(max = 100) String icon
    ) {}

    public record UpdateCategoryRequest(
        @NotBlank @Size(min = 1, max = 100) String name,
        @Size(max = 100) String icon
    ) {}

    public record CategoryItem(
        Long id,
        String name,
        String type,
        String source,
        String icon
    ) {}

    public record ContributorInput(
        @NotNull Long userId,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @Size(max = 255) String note
    ) {}

    public record ContributorItem(
        Long userId,
        String fullName,
        BigDecimal amount,
        String note
    ) {}

    public record CreateTransactionRequest(
        @NotNull Long categoryId,
        @NotBlank String type,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @NotBlank @Size(min = 1, max = 200) String title,
        @Size(max = 2000) String description,
        @NotNull LocalDate transactionDate,
        @Valid List<ContributorInput> contributors
    ) {}

    public record UpdateTransactionRequest(
        Long categoryId,
        @DecimalMin(value = "0.01") BigDecimal amount,
        @Size(min = 1, max = 200) String title,
        @Size(max = 2000) String description,
        LocalDate transactionDate,
        String status,
        @Valid List<ContributorInput> contributors
    ) {}

    public record TransactionItem(
        Long id,
        Long categoryId,
        String categoryName,
        String categoryIcon,
        Long createdBy,
        String createdByName,
        String type,
        BigDecimal amount,
        String title,
        String description,
        LocalDate transactionDate,
        String status,
        List<ContributorItem> contributors,
        Instant createdAt,
        String receiptUrl,
        boolean canEdit
    ) {}

    public record RestoreTransactionRequest(
        Long replacementCategoryId
    ) {}

    public record TrashedTransactionItem(
        Long id,
        Long categoryId,
        String categoryName,
        boolean categoryActive,
        boolean categoryMissing,
        String type,
        BigDecimal amount,
        String title,
        LocalDate transactionDate,
        Instant deletedAt,
        boolean canRestore,
        boolean canPermanentDelete
    ) {}

    public record MonthlyFinancePoint(
        String month,
        BigDecimal income,
        BigDecimal expense,
        BigDecimal net
    ) {}

    public record CategoryBreakdown(
        Long categoryId,
        String categoryName,
        String type,
        BigDecimal total
    ) {}

    public record FinanceSummaryResponse(
        LocalDate fromDate,
        LocalDate toDate,
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal netBalance,
        List<CategoryBreakdown> breakdown,
        List<MonthlyFinancePoint> monthlySeries
    ) {}

    public record CreateBudgetRequest(
        Long categoryId,
        @NotBlank @Size(min = 1, max = 150) String name,
        @NotNull @DecimalMin(value = "0.01") BigDecimal limitAmount,
        @DecimalMin(value = "1.00") @DecimalMax(value = "100.00") BigDecimal warningPercent,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate
    ) {}

    public record UpdateBudgetRequest(
        @Size(min = 1, max = 150) String name,
        @NotNull @DecimalMin(value = "0.01") BigDecimal limitAmount,
        @DecimalMin(value = "1.00") @DecimalMax(value = "100.00") BigDecimal warningPercent,
        LocalDate startDate,
        LocalDate endDate
    ) {}

    public record BudgetItem(
        Long id,
        Long categoryId,
        String categoryName,
        String name,
        BigDecimal limitAmount,
        BigDecimal spentAmount,
        BigDecimal remainingAmount,
        BigDecimal usagePercent,
        BigDecimal warningPercent,
        boolean warningTriggered,
        boolean exceeded,
        LocalDate startDate,
        LocalDate endDate,
        String status
    ) {}

    public record CreateSavingsGoalRequest(
        @NotBlank @Size(min = 1, max = 150) String name,
        @Size(max = 1000) String description,
        @NotNull @DecimalMin(value = "0.01") BigDecimal targetAmount,
        @DecimalMin(value = "0.00") BigDecimal currentAmount,
        LocalDate startDate,
        LocalDate targetDate
    ) {}

    public record UpdateSavingsGoalProgressRequest(
        @Size(min = 1, max = 150) String name,
        @Size(max = 1000) String description,
        @DecimalMin(value = "0.01") BigDecimal targetAmount,
        @DecimalMin(value = "0.00") BigDecimal currentAmount,
        LocalDate targetDate,
        String status,
        @Size(max = 500) String reason
    ) {}

    public record SavingsGoalItem(
        Long id,
        String name,
        String description,
        BigDecimal targetAmount,
        BigDecimal currentAmount,
        BigDecimal progressPercent,
        LocalDate startDate,
        LocalDate targetDate,
        String status,
        Instant deletedAt
    ) {}

    public record CreateContributionRequest(
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        LocalDate contributedAt,
        @Size(max = 500) String note
    ) {}

    public record UpdateContributionRequest(
        @DecimalMin(value = "0.01") BigDecimal amount,
        LocalDate contributedAt,
        @Size(max = 500) String note,
        @Size(max = 500) String reason
    ) {}

    public record ContributionItem(
        Long id,
        Long goalId,
        Long userId,
        String fullName,
        BigDecimal amount,
        LocalDate contributedAt,
        String note,
        Instant createdAt,
        Instant deletedAt,
        boolean canEdit
    ) {}

    public record MemberContributionTotal(
        Long userId,
        String fullName,
        BigDecimal totalAmount,
        long count
    ) {}

    public record SavingsGoalContributionsResponse(
        List<ContributionItem> items,
        List<ContributionItem> trashedItems,
        List<MemberContributionTotal> memberTotals,
        BigDecimal totalContributed
    ) {}
}
