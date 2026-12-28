package com.hometogether.finance.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.dto.SecurityDtos.PageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.finance.dto.FinanceDtos.*;
import com.hometogether.finance.service.FamilyFinanceService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/families/{familyId}/finance")
public class FamilyFinanceController {

    private final FamilyFinanceService financeService;

    public FamilyFinanceController(FamilyFinanceService financeService) {
        this.financeService = financeService;
    }

    @GetMapping("/categories")
    public List<CategoryItem> listCategories(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listCategories(currentUser, familyId);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryItem createCategory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody CreateCategoryRequest request
    ) {
        return financeService.createCategory(currentUser, familyId, request);
    }

    @PatchMapping("/categories/{categoryId}")
    public CategoryItem updateCategory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long categoryId,
        @Valid @RequestBody UpdateCategoryRequest request
    ) {
        return financeService.updateCategory(currentUser, familyId, categoryId, request);
    }

    @DeleteMapping("/categories/{categoryId}")
    public MessageResponse deleteCategory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long categoryId
    ) {
        return financeService.deactivateCategory(currentUser, familyId, categoryId);
    }

    @GetMapping("/categories/deleted")
    public List<CategoryItem> listDeletedCategories(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listDeletedCategories(currentUser, familyId);
    }

    @PostMapping("/categories/{categoryId}/restore")
    public CategoryItem restoreCategory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long categoryId
    ) {
        return financeService.restoreCategory(currentUser, familyId, categoryId);
    }

    @DeleteMapping("/categories/{categoryId}/permanent")
    public MessageResponse permanentDeleteCategory(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long categoryId
    ) {
        return financeService.permanentDeleteCategory(currentUser, familyId, categoryId);
    }

    @GetMapping("/transactions")
    public PageResponse<TransactionItem> listTransactions(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @RequestParam(required = false) String type,
        @RequestParam(required = false) Long categoryId,
        @RequestParam(required = false) Long createdBy,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return financeService.listTransactions(currentUser, familyId, type, categoryId, createdBy, status, from, to, q, page, size);
    }

    @PostMapping(value = "/transactions/{txId}/receipt", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public TransactionItem uploadReceipt(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long txId,
        @RequestPart("file") MultipartFile file
    ) {
        return financeService.uploadReceipt(currentUser, familyId, txId, file);
    }

    @PostMapping("/transactions")
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionItem createTransaction(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody CreateTransactionRequest request
    ) {
        return financeService.createTransaction(currentUser, familyId, request);
    }

    @PatchMapping("/transactions/{txId}")
    public TransactionItem updateTransaction(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long txId,
        @Valid @RequestBody UpdateTransactionRequest request
    ) {
        return financeService.updateTransaction(currentUser, familyId, txId, request);
    }

    @DeleteMapping("/transactions/{txId}")
    public MessageResponse deleteTransaction(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long txId
    ) {
        return financeService.softDeleteTransaction(currentUser, familyId, txId);
    }

    @GetMapping("/transactions/trash")
    public List<TrashedTransactionItem> listTrashedTransactions(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listTrashedTransactions(currentUser, familyId);
    }

    @PostMapping("/transactions/{txId}/restore")
    public TransactionItem restoreTransaction(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long txId,
        @RequestBody(required = false) RestoreTransactionRequest request
    ) {
        return financeService.restoreTransaction(currentUser, familyId, txId, request);
    }

    @DeleteMapping("/transactions/{txId}/permanent")
    public MessageResponse permanentDeleteTransaction(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long txId
    ) {
        return financeService.permanentDeleteTransaction(currentUser, familyId, txId);
    }

    @GetMapping("/summary")
    public FinanceSummaryResponse getSummary(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return financeService.getSummary(currentUser, familyId, from, to);
    }

    @GetMapping("/budgets")
    public List<BudgetItem> listBudgets(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listBudgets(currentUser, familyId);
    }

    @GetMapping("/budgets/trash")
    public List<BudgetItem> listTrashedBudgets(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listTrashedBudgets(currentUser, familyId);
    }

    @PostMapping("/budgets/{budgetId}/restore")
    public BudgetItem restoreBudget(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long budgetId
    ) {
        return financeService.restoreBudget(currentUser, familyId, budgetId);
    }

    @DeleteMapping("/budgets/{budgetId}/permanent")
    public MessageResponse permanentDeleteBudget(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long budgetId
    ) {
        return financeService.permanentDeleteBudget(currentUser, familyId, budgetId);
    }

    @PostMapping("/budgets")
    @ResponseStatus(HttpStatus.CREATED)
    public BudgetItem createBudget(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody CreateBudgetRequest request
    ) {
        return financeService.createBudget(currentUser, familyId, request);
    }

    @PatchMapping("/budgets/{budgetId}")
    public BudgetItem updateBudget(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long budgetId,
        @Valid @RequestBody UpdateBudgetRequest request
    ) {
        return financeService.updateBudget(currentUser, familyId, budgetId, request);
    }

    @DeleteMapping("/budgets/{budgetId}")
    public MessageResponse deleteBudget(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long budgetId
    ) {
        return financeService.deleteBudget(currentUser, familyId, budgetId);
    }

    @GetMapping("/savings-goals")
    public List<SavingsGoalItem> listSavingsGoals(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listSavingsGoals(currentUser, familyId);
    }

    @GetMapping("/savings-goals/trash")
    public List<SavingsGoalItem> listTrashedSavingsGoals(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return financeService.listTrashedSavingsGoals(currentUser, familyId);
    }

    @PostMapping("/savings-goals")
    @ResponseStatus(HttpStatus.CREATED)
    public SavingsGoalItem createSavingsGoal(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody CreateSavingsGoalRequest request
    ) {
        return financeService.createSavingsGoal(currentUser, familyId, request);
    }

    @PatchMapping("/savings-goals/{goalId}")
    public SavingsGoalItem updateSavingsGoalProgress(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId,
        @Valid @RequestBody UpdateSavingsGoalProgressRequest request
    ) {
        return financeService.updateSavingsGoalProgress(currentUser, familyId, goalId, request);
    }

    @DeleteMapping("/savings-goals/{goalId}")
    public MessageResponse deleteSavingsGoal(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId,
        @RequestParam(required = false) String reason
    ) {
        return financeService.softDeleteSavingsGoal(currentUser, familyId, goalId, reason);
    }

    @PostMapping("/savings-goals/{goalId}/restore")
    public SavingsGoalItem restoreSavingsGoal(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId
    ) {
        return financeService.restoreSavingsGoal(currentUser, familyId, goalId);
    }

    @DeleteMapping("/savings-goals/{goalId}/permanent")
    public MessageResponse permanentDeleteSavingsGoal(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId
    ) {
        return financeService.permanentDeleteSavingsGoal(currentUser, familyId, goalId);
    }

    @GetMapping("/savings-goals/{goalId}/contributions")
    public SavingsGoalContributionsResponse listGoalContributions(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId
    ) {
        return financeService.listGoalContributions(currentUser, familyId, goalId);
    }

    @PostMapping("/savings-goals/{goalId}/contributions")
    @ResponseStatus(HttpStatus.CREATED)
    public ContributionItem addGoalContribution(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId,
        @Valid @RequestBody CreateContributionRequest request
    ) {
        return financeService.addGoalContribution(currentUser, familyId, goalId, request);
    }

    @PatchMapping("/savings-goals/{goalId}/contributions/{contribId}")
    public ContributionItem updateGoalContribution(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId,
        @PathVariable Long contribId,
        @Valid @RequestBody UpdateContributionRequest request
    ) {
        return financeService.updateGoalContribution(currentUser, familyId, goalId, contribId, request);
    }

    @DeleteMapping("/savings-goals/{goalId}/contributions/{contribId}")
    public MessageResponse deleteGoalContribution(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId,
        @PathVariable Long contribId,
        @RequestParam(required = false) String reason
    ) {
        return financeService.softDeleteGoalContribution(currentUser, familyId, goalId, contribId, reason);
    }

    @PostMapping("/savings-goals/{goalId}/contributions/{contribId}/restore")
    public ContributionItem restoreGoalContribution(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long goalId,
        @PathVariable Long contribId
    ) {
        return financeService.restoreGoalContribution(currentUser, familyId, goalId, contribId);
    }
}
