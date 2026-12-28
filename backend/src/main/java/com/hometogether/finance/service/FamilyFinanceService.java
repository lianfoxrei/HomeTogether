package com.hometogether.finance.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.dto.SecurityDtos.PageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.dto.FinanceDtos.*;
import com.hometogether.finance.entity.FamilyBudget;
import com.hometogether.finance.entity.FinanceCategory;
import com.hometogether.finance.entity.FinanceTransaction;
import com.hometogether.finance.entity.SavingsGoal;
import com.hometogether.finance.entity.SavingsGoalContribution;
import com.hometogether.finance.entity.TransactionContributor;
import com.hometogether.finance.repository.FamilyBudgetRepository;
import com.hometogether.finance.repository.FinanceCategoryRepository;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.finance.repository.SavingsGoalContributionRepository;
import com.hometogether.finance.repository.SavingsGoalRepository;
import com.hometogether.finance.repository.TransactionContributorRepository;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.notification.service.NotificationEmailService;
import com.hometogether.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class FamilyFinanceService {

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FinanceCategoryRepository categoryRepository;
    private final FinanceTransactionRepository transactionRepository;
    private final TransactionContributorRepository contributorRepository;
    private final FamilyBudgetRepository budgetRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final SavingsGoalContributionRepository contributionRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final MediaStorageService mediaStorageService;

    private static final long CONTRIBUTION_EDIT_HOURS = 24L;
    private static final BigDecimal LARGE_TX_THRESHOLD = new BigDecimal("1000000");

    @Autowired(required = false)
    private NotificationService notificationService;

    @Autowired(required = false)
    private NotificationEmailService notificationEmailService;
    private static final long TRASH_RETENTION_DAYS = 30L;

    public FamilyFinanceService(
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        FinanceCategoryRepository categoryRepository,
        FinanceTransactionRepository transactionRepository,
        TransactionContributorRepository contributorRepository,
        FamilyBudgetRepository budgetRepository,
        SavingsGoalRepository savingsGoalRepository,
        SavingsGoalContributionRepository contributionRepository,
        UserRepository userRepository,
        AuditService auditService,
        MediaStorageService mediaStorageService
    ) {
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.contributorRepository = contributorRepository;
        this.budgetRepository = budgetRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.contributionRepository = contributionRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.mediaStorageService = mediaStorageService;
    }

    @Transactional(readOnly = true)
    public List<CategoryItem> listCategories(CurrentUser currentUser, Long familyId) {
        requireActiveFamilyMember(familyId, currentUser.userId());
        return categoryRepository.findAvailableForFamily(familyId).stream()
            .map(c -> new CategoryItem(c.getId(), c.getName(), c.getType(), c.getSource(), c.getIcon()))
            .toList();
    }

    @Transactional
    public CategoryItem createCategory(CurrentUser currentUser, Long familyId, CreateCategoryRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        String type = normalizeType(req.type());
        String cleanName = req.name().trim();
        if (categoryRepository.existsDuplicateNameIncludingArchived(familyId, type, cleanName, null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A category with this name already exists.");
        }
        FinanceCategory c = new FinanceCategory();
        c.setFamilyId(familyId);
        c.setName(cleanName);
        c.setType(type);
        c.setSource("CUSTOM");
        c.setIcon(trimToNull(req.icon()));
        c.setActive(true);
        c.setCreatedBy(currentUser.userId());
        c = categoryRepository.save(c);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_CATEGORY_CREATED", "FINANCE_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new CategoryItem(c.getId(), c.getName(), c.getType(), c.getSource(), c.getIcon());
    }

    @Transactional
    public CategoryItem updateCategory(CurrentUser currentUser, Long familyId, Long categoryId, UpdateCategoryRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        FinanceCategory c = categoryRepository.findById(categoryId)
            .filter(FinanceCategory::isActive)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found."));
        if (!"CUSTOM".equals(c.getSource()) || !Objects.equals(c.getFamilyId(), familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only custom categories belonging to this family can be edited.");
        }

        String cleanName = req.name().trim();
        if (categoryRepository.existsDuplicateNameIncludingArchived(familyId, c.getType(), cleanName, c.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A category with this name already exists.");
        }
        c.setName(cleanName);
        if (req.icon() != null) c.setIcon(trimToNull(req.icon()));
        c = categoryRepository.save(c);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_CATEGORY_UPDATED", "FINANCE_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new CategoryItem(c.getId(), c.getName(), c.getType(), c.getSource(), c.getIcon());
    }

    @Transactional(readOnly = true)
    public List<CategoryItem> listDeletedCategories(CurrentUser currentUser, Long familyId) {
        requireActiveFamilyMember(familyId, currentUser.userId());
        return categoryRepository.findAllByFamilyIdAndSourceAndActiveFalseOrderByUpdatedAtDesc(familyId, "CUSTOM")
            .stream()
            .map(c -> new CategoryItem(c.getId(), c.getName(), c.getType(), c.getSource(), c.getIcon()))
            .toList();
    }

    @Transactional
    public MessageResponse deactivateCategory(CurrentUser currentUser, Long familyId, Long categoryId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        FinanceCategory c = categoryRepository.findById(categoryId)
            .filter(FinanceCategory::isActive)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found."));
        if (!"CUSTOM".equals(c.getSource()) || !Objects.equals(c.getFamilyId(), familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "System categories cannot be deleted.");
        }

        boolean inUse = transactionRepository.existsByCategoryId(categoryId)
            || budgetRepository.existsByCategoryId(categoryId);
        if (!inUse) {
            String catName = c.getName();
            categoryRepository.delete(c);
            auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_CATEGORY_HARD_DELETED", "FINANCE_CATEGORY", categoryId, null, null, "SUCCESS", catName);
            return new MessageResponse("HARD_DELETED");
        }

        c.setActive(false);
        categoryRepository.save(c);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_CATEGORY_SOFT_DELETED", "FINANCE_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new MessageResponse("SOFT_DELETED");
    }

    @Transactional
    public CategoryItem restoreCategory(CurrentUser currentUser, Long familyId, Long categoryId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        FinanceCategory c = categoryRepository.findById(categoryId)
            .filter(cat -> !cat.isActive())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted category not found."));
        if (!"CUSTOM".equals(c.getSource()) || !Objects.equals(c.getFamilyId(), familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only custom categories belonging to this family can be restored.");
        }
        if (categoryRepository.existsDuplicateActiveName(familyId, c.getType(), c.getName(), c.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An active category with this name already exists.");
        }

        c.setActive(true);
        c = categoryRepository.save(c);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_CATEGORY_RESTORED", "FINANCE_CATEGORY", c.getId(), null, null, "SUCCESS", c.getName());
        return new CategoryItem(c.getId(), c.getName(), c.getType(), c.getSource(), c.getIcon());
    }

    @Transactional
    public MessageResponse permanentDeleteCategory(CurrentUser currentUser, Long familyId, Long categoryId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        FinanceCategory c = categoryRepository.findById(categoryId)
            .filter(cat -> !cat.isActive())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Archived category not found."));
        if (!"CUSTOM".equals(c.getSource()) || !Objects.equals(c.getFamilyId(), familyId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "System categories cannot be deleted.");
        }
        long txCount = transactionRepository.countByCategoryId(categoryId);
        long budgetCount = budgetRepository.countByCategoryId(categoryId);
        if (txCount > 0 || budgetCount > 0) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "CATEGORY_IN_USE:" + txCount + ":" + budgetCount
            );
        }
        String catName = c.getName();
        categoryRepository.delete(c);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_CATEGORY_PERMANENTLY_DELETED", "FINANCE_CATEGORY", categoryId, null, null, "SUCCESS", catName);
        return new MessageResponse("Category permanently deleted.");
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionItem> listTransactions(
        CurrentUser currentUser,
        Long familyId,
        String type,
        Long categoryId,
        Long createdBy,
        String status,
        LocalDate fromDate,
        LocalDate toDate,
        String query,
        int page,
        int size
    ) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);

        String cleanType = (type == null || type.isBlank()) ? null : normalizeType(type);
        String cleanStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String cleanQuery = (query == null || query.isBlank()) ? null : query.trim();

        Page<FinanceTransaction> result = transactionRepository.findFiltered(
            familyId, cleanType, categoryId, createdBy, cleanStatus, fromDate, toDate, cleanQuery, PageRequest.of(safePage, safeSize)
        );

        List<FinanceTransaction> txs = result.getContent();
        if (txs.isEmpty()) {
            return new PageResponse<>(List.of(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
        }

        List<Long> txIds = txs.stream().map(FinanceTransaction::getId).toList();
        List<TransactionContributor> allContribs = contributorRepository.findAllByTransactionIdIn(txIds);
        Map<Long, List<TransactionContributor>> contribsByTx = allContribs.stream()
            .collect(Collectors.groupingBy(TransactionContributor::getTransactionId));

        Set<Long> userIds = new HashSet<>();
        txs.forEach(t -> userIds.add(t.getCreatedBy()));
        allContribs.forEach(c -> userIds.add(c.getUserId()));
        Map<Long, String> userNames = userRepository.findAllById(userIds).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));

        Set<Long> catIds = txs.stream().map(FinanceTransaction::getCategoryId).collect(Collectors.toSet());
        Map<Long, FinanceCategory> catsById = categoryRepository.findAllById(catIds).stream()
            .collect(Collectors.toMap(FinanceCategory::getId, Function.identity()));

        Instant now = Instant.now();
        List<TransactionItem> items = txs.stream()
            .map(t -> {
                FinanceCategory cat = catsById.get(t.getCategoryId());
                return new TransactionItem(
                    t.getId(),
                    t.getCategoryId(),
                    cat != null ? cat.getName() : "",
                    cat != null ? cat.getIcon() : null,
                    t.getCreatedBy(),
                    userNames.getOrDefault(t.getCreatedBy(), ""),
                    t.getType(),
                    t.getAmount(),
                    t.getTitle(),
                    t.getDescription(),
                    t.getTransactionDate(),
                    t.getStatus(),
                    contribsByTx.getOrDefault(t.getId(), List.of()).stream()
                        .map(c -> new ContributorItem(c.getUserId(), userNames.getOrDefault(c.getUserId(), ""), c.getAmount(), c.getNote()))
                        .toList(),
                    t.getCreatedAt(),
                    mediaStorageService.buildSignedUrlForMedia(t.getReceiptMediaId()),
                    canModifyTransaction(me, t, now)
                );
            })
            .toList();

        return new PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional
    public TransactionItem createTransaction(CurrentUser currentUser, Long familyId, CreateTransactionRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        if ("VIEWER".equals(me.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot create finance transactions.");
        }

        String type = normalizeType(req.type());
        FinanceCategory cat = validateCategoryForFamily(req.categoryId(), familyId, type);

        FinanceTransaction tx = new FinanceTransaction();
        tx.setFamilyId(familyId);
        tx.setCategoryId(cat.getId());
        tx.setCreatedBy(currentUser.userId());
        tx.setType(type);
        tx.setAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        tx.setTitle(req.title().trim());
        tx.setDescription(trimToNull(req.description()));
        tx.setTransactionDate(req.transactionDate());
        tx.setStatus("ACTIVE");
        tx = transactionRepository.save(tx);

        List<ContributorItem> contribItems = saveContributors(familyId, tx.getId(), req.contributors());

        String creatorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_TRANSACTION_CREATED", "FINANCE_TRANSACTION", tx.getId(), null, null, "SUCCESS", tx.getTitle() + " · " + formatVnd(tx.getAmount()) + " · " + tx.getTransactionDate());
        if ("EXPENSE".equals(type)) {
            evaluateBudgetAlerts(familyId, tx.getCategoryId(), tx.getTransactionDate());
        }

        return new TransactionItem(
            tx.getId(), cat.getId(), cat.getName(), cat.getIcon(), tx.getCreatedBy(), creatorName,
            tx.getType(), tx.getAmount(), tx.getTitle(), tx.getDescription(),
            tx.getTransactionDate(), tx.getStatus(), contribItems, tx.getCreatedAt(),
            mediaStorageService.buildSignedUrlForMedia(tx.getReceiptMediaId()),
            true
        );
    }

    @Transactional
    public TransactionItem updateTransaction(CurrentUser currentUser, Long familyId, Long txId, UpdateTransactionRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FinanceTransaction tx = transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNull(txId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found."));

        if (!canModifyTransaction(me, tx, Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Members can only edit or delete their own transactions within 24 hours."
            );
        }

        if (req.categoryId() != null) {
            FinanceCategory cat = validateCategoryForFamily(req.categoryId(), familyId, tx.getType());
            tx.setCategoryId(cat.getId());
        }
        if (req.amount() != null) {
            tx.setAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        }
        if (req.title() != null && !req.title().isBlank()) {
            tx.setTitle(req.title().trim());
        }
        if (req.description() != null) {
            tx.setDescription(trimToNull(req.description()));
        }
        if (req.transactionDate() != null) {
            tx.setTransactionDate(req.transactionDate());
        }
        if (req.status() != null && !req.status().isBlank()) {
            String nextStatus = req.status().trim().toUpperCase();
            if (!"ACTIVE".equals(nextStatus) && !"CANCELLED".equals(nextStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or CANCELLED.");
            }
            tx.setStatus(nextStatus);
        }
        tx = transactionRepository.save(tx);

        List<ContributorItem> contribItems;
        if (req.contributors() != null) {
            contributorRepository.deleteAllByTransactionId(tx.getId());
            contribItems = saveContributors(familyId, tx.getId(), req.contributors());
        } else {
            List<TransactionContributor> existing = contributorRepository.findAllByTransactionIdIn(List.of(tx.getId()));
            Map<Long, String> names = userRepository.findAllById(existing.stream().map(TransactionContributor::getUserId).toList())
                .stream().collect(Collectors.toMap(User::getId, User::getFullName));
            contribItems = existing.stream()
                .map(c -> new ContributorItem(c.getUserId(), names.getOrDefault(c.getUserId(), ""), c.getAmount(), c.getNote()))
                .toList();
        }

        FinanceCategory cat = categoryRepository.findById(tx.getCategoryId()).orElse(null);
        String catName = cat != null ? cat.getName() : "";
        String catIcon = cat != null ? cat.getIcon() : null;
        String creatorName = userRepository.findById(tx.getCreatedBy()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_TRANSACTION_UPDATED", "FINANCE_TRANSACTION", tx.getId(), null, null, "SUCCESS", tx.getTitle() + " · " + formatVnd(tx.getAmount()) + " · " + tx.getTransactionDate());
        if ("EXPENSE".equals(tx.getType()) && "POSTED".equals(tx.getStatus())) {
            evaluateBudgetAlerts(familyId, tx.getCategoryId(), tx.getTransactionDate());
        }
        if ((me.isOwner() || me.hasAdminPrivilege())
            && (tx.getAmount().compareTo(LARGE_TX_THRESHOLD) >= 0 || !Objects.equals(tx.getCreatedBy(), currentUser.userId()))) {
            String actorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("Quản trị viên");
            notifyFamilyMembers(
                familyId,
                currentUser.userId(),
                "FINANCE_LARGE_TX_MODIFIED",
                "Giao dịch gia đình vừa được chỉnh sửa",
                actorName + " vừa sửa giao dịch \"" + tx.getTitle() + "\" (" + formatVnd(tx.getAmount()) + "). Xem chi tiết trong nhật ký hoạt động.",
                "FINANCE_AUDIT",
                familyId
            );
        }

        return new TransactionItem(
            tx.getId(), tx.getCategoryId(), catName, catIcon, tx.getCreatedBy(), creatorName,
            tx.getType(), tx.getAmount(), tx.getTitle(), tx.getDescription(),
            tx.getTransactionDate(), tx.getStatus(), contribItems, tx.getCreatedAt(),
            mediaStorageService.buildSignedUrlForMedia(tx.getReceiptMediaId()),
            true
        );
    }

    @Transactional
    public TransactionItem uploadReceipt(CurrentUser currentUser, Long familyId, Long txId, MultipartFile file) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FinanceTransaction tx = transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNull(txId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found."));

        if (!canModifyTransaction(me, tx, Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Members can only edit or delete their own transactions within 24 hours."
            );
        }

        MediaStorageService.MediaItem media = mediaStorageService.uploadReceiptImage(currentUser.userId(), tx.getId(), file);
        tx.setReceiptMediaId(media.id());
        tx = transactionRepository.save(tx);

        List<TransactionContributor> existing = contributorRepository.findAllByTransactionIdIn(List.of(tx.getId()));
        Map<Long, String> names = userRepository.findAllById(existing.stream().map(TransactionContributor::getUserId).toList())
            .stream().collect(Collectors.toMap(User::getId, User::getFullName));
        List<ContributorItem> contribItems = existing.stream()
            .map(c -> new ContributorItem(c.getUserId(), names.getOrDefault(c.getUserId(), ""), c.getAmount(), c.getNote()))
            .toList();
        FinanceCategory cat = categoryRepository.findById(tx.getCategoryId()).orElse(null);
        String catName = cat != null ? cat.getName() : "";
        String catIcon = cat != null ? cat.getIcon() : null;
        String creatorName = userRepository.findById(tx.getCreatedBy()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_TRANSACTION_UPDATED", "FINANCE_TRANSACTION", tx.getId(), null, null, "SUCCESS", "RECEIPT");

        return new TransactionItem(
            tx.getId(), tx.getCategoryId(), catName, catIcon, tx.getCreatedBy(), creatorName,
            tx.getType(), tx.getAmount(), tx.getTitle(), tx.getDescription(),
            tx.getTransactionDate(), tx.getStatus(), contribItems, tx.getCreatedAt(),
            media.signedUrl(),
            true
        );
    }

    @Transactional
    public MessageResponse softDeleteTransaction(CurrentUser currentUser, Long familyId, Long txId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FinanceTransaction tx = transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNull(txId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found."));

        if (!canModifyTransaction(me, tx, Instant.now())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Members can only edit or delete their own transactions within 24 hours."
            );
        }

        tx.setDeletedAt(Instant.now());
        transactionRepository.save(tx);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_TRANSACTION_DELETED", "FINANCE_TRANSACTION", tx.getId(), null, null, "SUCCESS", tx.getTitle() + " · " + formatVnd(tx.getAmount()) + " · " + tx.getTransactionDate());
        if ((me.isOwner() || me.hasAdminPrivilege())
            && (tx.getAmount().compareTo(LARGE_TX_THRESHOLD) >= 0 || !Objects.equals(tx.getCreatedBy(), currentUser.userId()))) {
            String actorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("Quản trị viên");
            notifyFamilyMembers(
                familyId,
                currentUser.userId(),
                "FINANCE_LARGE_TX_MODIFIED",
                "Giao dịch gia đình vừa bị xóa",
                actorName + " vừa xóa giao dịch \"" + tx.getTitle() + "\" (" + formatVnd(tx.getAmount()) + "). Xem chi tiết trong nhật ký hoạt động.",
                "FINANCE_AUDIT",
                familyId
            );
        }
        return new MessageResponse("Transaction deleted.");
    }

    @Transactional(readOnly = true)
    public List<TrashedTransactionItem> listTrashedTransactions(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, ChronoUnit.DAYS);
        List<FinanceTransaction> trashed = transactionRepository.findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(familyId)
            .stream()
            .filter(t -> t.getDeletedAt() != null && t.getDeletedAt().isAfter(cutoff))
            .toList();
        if (trashed.isEmpty()) return List.of();

        Map<Long, FinanceCategory> cats = categoryRepository.findAllById(
            trashed.stream().map(FinanceTransaction::getCategoryId).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(FinanceCategory::getId, Function.identity()));

        boolean isAdmin = me.isOwner() || me.hasAdminPrivilege();
        return trashed.stream().map(t -> {
            FinanceCategory c = cats.get(t.getCategoryId());
            boolean missing = c == null;
            boolean active = c != null && c.isActive();
            boolean canRestore = isAdmin || (!"VIEWER".equals(me.getRole()) && Objects.equals(t.getCreatedBy(), currentUser.userId()));
            return new TrashedTransactionItem(
                t.getId(), t.getCategoryId(), c != null ? c.getName() : null,
                active, missing, t.getType(), t.getAmount(), t.getTitle(),
                t.getTransactionDate(), t.getDeletedAt(), canRestore, isAdmin
            );
        }).toList();
    }

    @Transactional
    public TransactionItem restoreTransaction(CurrentUser currentUser, Long familyId, Long txId, RestoreTransactionRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FinanceTransaction tx = transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(txId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted transaction not found."));
        boolean isAdmin = me.isOwner() || me.hasAdminPrivilege();
        if (!isAdmin && ("VIEWER".equals(me.getRole()) || !Objects.equals(tx.getCreatedBy(), currentUser.userId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the creator can restore this transaction.");
        }
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, ChronoUnit.DAYS);
        if (tx.getDeletedAt() != null && tx.getDeletedAt().isBefore(cutoff)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Transaction has exceeded the 30-day trash retention period.");
        }

        FinanceCategory cat = categoryRepository.findById(tx.getCategoryId()).orElse(null);
        if (req != null && req.replacementCategoryId() != null) {
            cat = validateCategoryForFamily(req.replacementCategoryId(), familyId, tx.getType());
            tx.setCategoryId(cat.getId());
        } else if (cat == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Original category was permanently deleted. Please choose a replacement category before restoring."
            );
        } else if (!cat.isActive()) {
            // Auto-restore archived category if no duplicate active name exists
            if (!categoryRepository.existsDuplicateActiveName(familyId, cat.getType(), cat.getName(), cat.getId())) {
                cat.setActive(true);
                categoryRepository.save(cat);
            } else {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Original category is archived and conflicts with an active category. Please choose a replacement category."
                );
            }
        }

        tx.setDeletedAt(null);
        tx = transactionRepository.save(tx);
        String creatorName = userRepository.findById(tx.getCreatedBy()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_TRANSACTION_RESTORED", "FINANCE_TRANSACTION", tx.getId(), null, null, "SUCCESS", tx.getTitle() + " · " + formatVnd(tx.getAmount()) + " · " + tx.getTransactionDate());
        return new TransactionItem(
            tx.getId(), cat.getId(), cat.getName(), cat.getIcon(), tx.getCreatedBy(), creatorName,
            tx.getType(), tx.getAmount(), tx.getTitle(), tx.getDescription(),
            tx.getTransactionDate(), tx.getStatus(), List.of(), tx.getCreatedAt(),
            mediaStorageService.buildSignedUrlForMedia(tx.getReceiptMediaId()),
            canModifyTransaction(me, tx, Instant.now())
        );
    }

    @Transactional
    public MessageResponse permanentDeleteTransaction(CurrentUser currentUser, Long familyId, Long txId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        FinanceTransaction tx = transactionRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(txId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted transaction not found."));
        String detail = tx.getTitle() + " · " + formatVnd(tx.getAmount()) + " · " + tx.getTransactionDate();
        contributorRepository.deleteAllByTransactionId(tx.getId());
        transactionRepository.delete(tx);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_TRANSACTION_PERMANENTLY_DELETED", "FINANCE_TRANSACTION", txId, null, null, "SUCCESS", detail);
        return new MessageResponse("Transaction permanently deleted.");
    }

    private boolean canModifyTransaction(FamilyMember me, FinanceTransaction tx, Instant now) {
        if (me.isOwner() || me.hasAdminPrivilege()) return true;
        if ("VIEWER".equals(me.getRole())) return false;
        if (!Objects.equals(tx.getCreatedBy(), me.getUserId())) return false;
        Instant created = tx.getCreatedAt();
        return created == null || created.plus(CONTRIBUTION_EDIT_HOURS, java.time.temporal.ChronoUnit.HOURS).isAfter(now);
    }

    @Transactional(readOnly = true)
    public FinanceSummaryResponse getSummary(CurrentUser currentUser, Long familyId, LocalDate fromDate, LocalDate toDate) {
        requireActiveFamilyMember(familyId, currentUser.userId());
        LocalDate from = fromDate != null ? fromDate : LocalDate.now().withDayOfMonth(1);
        LocalDate to = toDate != null ? toDate : from.withDayOfMonth(from.lengthOfMonth());

        // Only ACTIVE & non-deleted transactions; contributors are never added to totals (SRS 8.4)
        List<FinanceTransaction> active = transactionRepository.findActiveInPeriod(familyId, from, to);

        BigDecimal totalIncome = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalExpense = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        Map<Long, BigDecimal> byCat = new HashMap<>();
        Map<Long, String> catType = new HashMap<>();

        for (FinanceTransaction t : active) {
            if ("INCOME".equals(t.getType())) {
                totalIncome = totalIncome.add(t.getAmount());
            } else if ("EXPENSE".equals(t.getType())) {
                totalExpense = totalExpense.add(t.getAmount());
            }
            byCat.merge(t.getCategoryId(), t.getAmount(), BigDecimal::add);
            catType.put(t.getCategoryId(), t.getType());
        }

        Map<Long, String> catNames = byCat.isEmpty() ? Map.of() :
            categoryRepository.findAllById(byCat.keySet()).stream()
                .collect(Collectors.toMap(FinanceCategory::getId, FinanceCategory::getName));

        List<CategoryBreakdown> breakdown = byCat.entrySet().stream()
            .map(e -> new CategoryBreakdown(e.getKey(), catNames.getOrDefault(e.getKey(), ""), catType.get(e.getKey()), e.getValue()))
            .sorted((a, b) -> b.total().compareTo(a.total()))
            .toList();

        // Build 6-month series ending at `to`'s month for Overview charts
        LocalDate seriesEnd = to.withDayOfMonth(to.lengthOfMonth());
        LocalDate seriesStart = to.withDayOfMonth(1).minusMonths(5);
        List<FinanceTransaction> sixMonthTxs = transactionRepository.findActiveInPeriod(familyId, seriesStart, seriesEnd);
        Map<String, BigDecimal> monthIncome = new HashMap<>();
        Map<String, BigDecimal> monthExpense = new HashMap<>();
        for (FinanceTransaction t : sixMonthTxs) {
            String ym = t.getTransactionDate().toString().substring(0, 7);
            if ("INCOME".equals(t.getType())) {
                monthIncome.merge(ym, t.getAmount(), BigDecimal::add);
            } else if ("EXPENSE".equals(t.getType())) {
                monthExpense.merge(ym, t.getAmount(), BigDecimal::add);
            }
        }
        List<MonthlyFinancePoint> monthlySeries = new java.util.ArrayList<>(6);
        for (int i = 0; i < 6; i++) {
            LocalDate mDate = seriesStart.plusMonths(i);
            String ym = mDate.toString().substring(0, 7);
            BigDecimal inc = monthIncome.getOrDefault(ym, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal exp = monthExpense.getOrDefault(ym, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            monthlySeries.add(new MonthlyFinancePoint(ym, inc, exp, inc.subtract(exp)));
        }

        return new FinanceSummaryResponse(from, to, totalIncome, totalExpense, totalIncome.subtract(totalExpense), breakdown, monthlySeries);
    }

    @Transactional(readOnly = true)
    public List<BudgetItem> listBudgets(CurrentUser currentUser, Long familyId) {
        requireActiveFamilyMember(familyId, currentUser.userId());
        List<FamilyBudget> budgets = budgetRepository.findAllByFamilyIdOrderByStartDateDesc(familyId).stream()
            .filter(b -> b.getDeletedAt() == null)
            .toList();
        Set<Long> catIds = budgets.stream().map(FamilyBudget::getCategoryId).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, String> catNames = catIds.isEmpty() ? Map.of() :
            categoryRepository.findAllById(catIds).stream().collect(Collectors.toMap(FinanceCategory::getId, FinanceCategory::getName));

        return budgets.stream().map(b -> toBudgetItem(b, catNames.get(b.getCategoryId()))).toList();
    }

    @Transactional(readOnly = true)
    public List<BudgetItem> listTrashedBudgets(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, ChronoUnit.DAYS);
        List<FamilyBudget> trashed = budgetRepository.findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(familyId).stream()
            .filter(b -> b.getDeletedAt() != null && b.getDeletedAt().isAfter(cutoff))
            .toList();
        Set<Long> catIds = trashed.stream().map(FamilyBudget::getCategoryId).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, String> catNames = catIds.isEmpty() ? Map.of() :
            categoryRepository.findAllById(catIds).stream().collect(Collectors.toMap(FinanceCategory::getId, FinanceCategory::getName));
        return trashed.stream().map(b -> toBudgetItem(b, catNames.get(b.getCategoryId()))).toList();
    }

    @Transactional
    public BudgetItem restoreBudget(CurrentUser currentUser, Long familyId, Long budgetId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        FamilyBudget b = budgetRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(budgetId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted budget not found."));
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, ChronoUnit.DAYS);
        if (b.getDeletedAt() != null && b.getDeletedAt().isBefore(cutoff)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Budget has exceeded the 30-day retention period.");
        }
        boolean overlaps = b.getCategoryId() != null
            ? budgetRepository.existsOverlappingCategoryBudgetExcludingId(familyId, b.getCategoryId(), b.getStartDate(), b.getEndDate(), b.getId())
            : budgetRepository.existsOverlappingGeneralBudgetExcludingId(familyId, b.getStartDate(), b.getEndDate(), b.getId());
        if (overlaps) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A budget for this category already overlaps with the selected period.");
        }
        b.setDeletedAt(null);
        b = budgetRepository.save(b);
        String catName = b.getCategoryId() == null ? null :
            categoryRepository.findById(b.getCategoryId()).map(FinanceCategory::getName).orElse(null);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_BUDGET_RESTORED", "FAMILY_BUDGET", b.getId(), null, null, "SUCCESS", b.getName() + " · " + formatVnd(b.getLimitAmount()));
        return toBudgetItem(b, catName);
    }

    @Transactional
    public MessageResponse permanentDeleteBudget(CurrentUser currentUser, Long familyId, Long budgetId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        FamilyBudget b = budgetRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(budgetId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Archived budget not found."));
        String detail = b.getName() + " · " + formatVnd(b.getLimitAmount());
        budgetRepository.delete(b);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_BUDGET_PERMANENTLY_DELETED", "FAMILY_BUDGET", budgetId, null, null, "SUCCESS", detail);
        return new MessageResponse("Budget permanently deleted.");
    }

    @Transactional
    public BudgetItem createBudget(CurrentUser currentUser, Long familyId, CreateBudgetRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        if (req.endDate().isBefore(req.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End date must be on or after start date.");
        }
        String catName = null;
        if (req.categoryId() != null) {
            FinanceCategory cat = validateCategoryForFamily(req.categoryId(), familyId, "EXPENSE");
            catName = cat.getName();
            if (budgetRepository.existsOverlappingCategoryBudget(familyId, req.categoryId(), req.startDate(), req.endDate())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A budget for this category already overlaps with the selected period.");
            }
        } else {
            if (budgetRepository.existsOverlappingGeneralBudget(familyId, req.startDate(), req.endDate())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A general budget already overlaps with the selected period.");
            }
        }

        FamilyBudget b = new FamilyBudget();
        b.setFamilyId(familyId);
        b.setCategoryId(req.categoryId());
        b.setName(req.name().trim());
        b.setLimitAmount(req.limitAmount().setScale(2, RoundingMode.HALF_UP));
        b.setWarningPercent(req.warningPercent() != null ? req.warningPercent() : new BigDecimal("80.00"));
        b.setStartDate(req.startDate());
        b.setEndDate(req.endDate());
        b.setStatus("ACTIVE");
        b.setCreatedBy(currentUser.userId());
        b = budgetRepository.save(b);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_BUDGET_CREATED", "FAMILY_BUDGET", b.getId(), null, null, "SUCCESS", b.getName() + " · " + formatVnd(b.getLimitAmount()));
        evaluateBudgetAlertForBudget(b, familyId);
        return toBudgetItem(b, catName);
    }

    @Transactional
    public BudgetItem updateBudget(CurrentUser currentUser, Long familyId, Long budgetId, UpdateBudgetRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        FamilyBudget b = budgetRepository.findByIdAndFamilyId(budgetId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found."));
        if (!"ACTIVE".equals(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only active budgets can be updated.");
        }

        LocalDate today = LocalDate.now();
        boolean isPast = b.getEndDate().isBefore(today);
        boolean isRunning = !b.getStartDate().isAfter(today) && !isPast;

        LocalDate nextStart = req.startDate() != null ? req.startDate() : b.getStartDate();
        LocalDate nextEnd = req.endDate() != null ? req.endDate() : b.getEndDate();
        boolean startChanged = !nextStart.equals(b.getStartDate());
        boolean endChanged = !nextEnd.equals(b.getEndDate());

        // Past budget: lock time fields completely (read-only for past reconciliation)
        if (isPast && (startChanged || endChanged)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ended budgets cannot have their dates modified.");
        }

        // Running budget: block changing startDate if expenses already occurred in this period
        if (isRunning && startChanged) {
            long txCount = transactionRepository.countActiveExpensesForBudget(
                familyId, b.getCategoryId(), b.getStartDate(), b.getEndDate()
            );
            if (txCount > 0) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot change start date of a running budget that already has transactions."
                );
            }
        }

        if (nextEnd.isBefore(nextStart)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End date must be on or after start date.");
        }

        // Check overlap with other active budgets of the same category (or general)
        if (startChanged || endChanged) {
            boolean overlaps = b.getCategoryId() != null
                ? budgetRepository.existsOverlappingCategoryBudgetExcludingId(familyId, b.getCategoryId(), nextStart, nextEnd, b.getId())
                : budgetRepository.existsOverlappingGeneralBudgetExcludingId(familyId, nextStart, nextEnd, b.getId());
            if (overlaps) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A budget for this category already overlaps with the selected period.");
            }
        }

        String beforeJson = "{\"name\":\"" + esc(b.getName()) + "\",\"limit\":" + b.getLimitAmount()
            + ",\"startDate\":\"" + b.getStartDate() + "\",\"endDate\":\"" + b.getEndDate() + "\"}";

        if (req.name() != null && !req.name().isBlank()) {
            b.setName(req.name().trim());
        }
        b.setLimitAmount(req.limitAmount().setScale(2, RoundingMode.HALF_UP));
        if (req.warningPercent() != null) {
            b.setWarningPercent(req.warningPercent());
        }
        b.setStartDate(nextStart);
        b.setEndDate(nextEnd);
        b = budgetRepository.save(b);

        String afterJson = "{\"name\":\"" + esc(b.getName()) + "\",\"limit\":" + b.getLimitAmount()
            + ",\"startDate\":\"" + b.getStartDate() + "\",\"endDate\":\"" + b.getEndDate() + "\"}";

        String catName = b.getCategoryId() == null ? null :
            categoryRepository.findById(b.getCategoryId()).map(FinanceCategory::getName).orElse(null);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_BUDGET_UPDATED", "FAMILY_BUDGET", b.getId(), beforeJson, afterJson, "SUCCESS", b.getName() + " · " + formatVnd(b.getLimitAmount()));
        String actorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("Quản trị viên");
        notifyFamilyMembers(
            familyId,
            currentUser.userId(),
            "FINANCE_BUDGET_UPDATED",
            "Hạn mức ngân sách vừa được cập nhật",
            actorName + " vừa cập nhật ngân sách \"" + b.getName() + "\" thành " + formatVnd(b.getLimitAmount()) + ".",
            "FINANCE_BUDGET",
            b.getId()
        );
        evaluateBudgetAlertForBudget(b, familyId);
        return toBudgetItem(b, catName);
    }

    @Transactional
    public MessageResponse deleteBudget(CurrentUser currentUser, Long familyId, Long budgetId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        FamilyBudget b = budgetRepository.findByIdAndFamilyId(budgetId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found."));
        if (!"ACTIVE".equals(b.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only active budgets can be deleted.");
        }

        long spentCount = transactionRepository.countActiveExpensesForBudget(
            familyId, b.getCategoryId(), b.getStartDate(), b.getEndDate()
        );
        String detail = b.getName() + " · " + formatVnd(b.getLimitAmount());
        if (spentCount == 0) {
            budgetRepository.delete(b);
            auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_BUDGET_PERMANENTLY_DELETED", "FAMILY_BUDGET", budgetId, null, null, "SUCCESS", detail);
            return new MessageResponse("HARD_DELETED");
        }

        b.setDeletedAt(Instant.now());
        budgetRepository.save(b);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FINANCE_BUDGET_DELETED", "FAMILY_BUDGET", budgetId, null, null, "SUCCESS", detail);
        return new MessageResponse("SOFT_DELETED");
    }

    @Transactional(readOnly = true)
    public List<SavingsGoalItem> listSavingsGoals(CurrentUser currentUser, Long familyId) {
        requireActiveFamilyMember(familyId, currentUser.userId());
        return savingsGoalRepository.findAllByFamilyIdAndDeletedAtIsNullOrderByCreatedAtDesc(familyId).stream()
            .map(this::toSavingsGoalItem)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<SavingsGoalItem> listTrashedSavingsGoals(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, java.time.temporal.ChronoUnit.DAYS);
        return savingsGoalRepository.findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(familyId).stream()
            .filter(g -> g.getDeletedAt() != null && g.getDeletedAt().isAfter(cutoff))
            .map(this::toSavingsGoalItem)
            .toList();
    }

    @Transactional
    public SavingsGoalItem createSavingsGoal(CurrentUser currentUser, Long familyId, CreateSavingsGoalRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        // SRS 8.6: Savings goals track progress only; never auto-create finance transactions
        SavingsGoal g = new SavingsGoal();
        g.setFamilyId(familyId);
        g.setName(req.name().trim());
        g.setDescription(trimToNull(req.description()));
        g.setTargetAmount(req.targetAmount().setScale(2, RoundingMode.HALF_UP));
        g.setCurrentAmount(req.currentAmount() != null ? req.currentAmount().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        g.setStartDate(req.startDate());
        g.setTargetDate(req.targetDate());
        g.setStatus("ACTIVE");
        g.setCreatedBy(currentUser.userId());
        g = savingsGoalRepository.save(g);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_GOAL_CREATED", "SAVINGS_GOAL", g.getId(), null, goalAuditJson(g), "SUCCESS", null);
        return toSavingsGoalItem(g);
    }

    @Transactional
    public SavingsGoalItem updateSavingsGoalProgress(
        CurrentUser currentUser,
        Long familyId,
        Long goalId,
        UpdateSavingsGoalProgressRequest req
    ) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));

        String beforeJson = goalAuditJson(g);
        if (req.name() != null && !req.name().isBlank()) {
            g.setName(req.name().trim());
        }
        if (req.description() != null) {
            g.setDescription(trimToNull(req.description()));
        }
        if (req.targetAmount() != null) {
            g.setTargetAmount(req.targetAmount().setScale(2, RoundingMode.HALF_UP));
        }
        if (req.targetDate() != null) {
            g.setTargetDate(req.targetDate());
        }
        if (req.currentAmount() != null) {
            g.setCurrentAmount(req.currentAmount().setScale(2, RoundingMode.HALF_UP));
        }
        if (req.status() != null && !req.status().isBlank()) {
            String next = req.status().trim().toUpperCase();
            if (!"ACTIVE".equals(next) && !"COMPLETED".equals(next) && !"ARCHIVED".equals(next) && !"CANCELLED".equals(next)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid savings goal status.");
            }
            g.setStatus(next);
        } else if (g.getCurrentAmount().compareTo(g.getTargetAmount()) >= 0 && "ACTIVE".equals(g.getStatus())) {
            g.setStatus("COMPLETED");
        }
        g = savingsGoalRepository.save(g);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_GOAL_UPDATED", "SAVINGS_GOAL", g.getId(), beforeJson, goalAuditJson(g), "SUCCESS", trimToNull(req.reason()));
        return toSavingsGoalItem(g);
    }

    @Transactional
    public MessageResponse softDeleteSavingsGoal(CurrentUser currentUser, Long familyId, Long goalId, String reason) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));
        String beforeJson = goalAuditJson(g);
        boolean hasFunds = (g.getCurrentAmount() != null && g.getCurrentAmount().compareTo(BigDecimal.ZERO) > 0)
            || !contributionRepository.findAllBySavingsGoalIdAndFamilyIdAndDeletedAtIsNullOrderByContributedAtDescCreatedAtDesc(g.getId(), familyId).isEmpty();
        if (!hasFunds) {
            String name = g.getName();
            savingsGoalRepository.delete(g);
            auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_GOAL_PERMANENTLY_DELETED", "SAVINGS_GOAL", goalId, beforeJson, "{\"hardDeleted\":true}", "SUCCESS", name);
            return new MessageResponse("HARD_DELETED");
        }
        g.setDeletedAt(Instant.now());
        savingsGoalRepository.save(g);

        String auditNote = trimToNull(reason) != null ? (g.getName() + " — " + trimToNull(reason)) : g.getName();
        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_GOAL_DELETED", "SAVINGS_GOAL", g.getId(), beforeJson, "{\"deleted\":true}", "SUCCESS", auditNote);
        return new MessageResponse("Savings goal moved to archive (30 days).");
    }

    @Transactional
    public MessageResponse permanentDeleteSavingsGoal(CurrentUser currentUser, Long familyId, Long goalId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);
        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Archived savings goal not found."));
        String detail = g.getName() + " · " + formatVnd(g.getCurrentAmount());
        savingsGoalRepository.delete(g);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_GOAL_PERMANENTLY_DELETED", "SAVINGS_GOAL", goalId, null, null, "SUCCESS", detail);
        return new MessageResponse("Savings goal permanently deleted.");
    }

    @Transactional
    public SavingsGoalItem restoreSavingsGoal(CurrentUser currentUser, Long familyId, Long goalId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trashed savings goal not found."));
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, java.time.temporal.ChronoUnit.DAYS);
        if (g.getDeletedAt() == null || !g.getDeletedAt().isAfter(cutoff)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Trash retention period (30 days) has expired.");
        }
        g.setDeletedAt(null);
        g = savingsGoalRepository.save(g);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_GOAL_RESTORED", "SAVINGS_GOAL", g.getId(), "{\"deleted\":true}", goalAuditJson(g), "SUCCESS", g.getName());
        return toSavingsGoalItem(g);
    }

    @Transactional(readOnly = true)
    public SavingsGoalContributionsResponse listGoalContributions(CurrentUser currentUser, Long familyId, Long goalId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));

        List<SavingsGoalContribution> active = contributionRepository
            .findAllBySavingsGoalIdAndFamilyIdAndDeletedAtIsNullOrderByContributedAtDescCreatedAtDesc(goalId, familyId);
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, java.time.temporal.ChronoUnit.DAYS);
        List<SavingsGoalContribution> trashed = (me.isOwner() || me.hasAdminPrivilege())
            ? contributionRepository
                .findAllBySavingsGoalIdAndFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(goalId, familyId)
                .stream()
                .filter(c -> c.getDeletedAt() != null && c.getDeletedAt().isAfter(cutoff))
                .toList()
            : List.of();

        Set<Long> userIds = new HashSet<>();
        active.forEach(c -> userIds.add(c.getUserId()));
        trashed.forEach(c -> userIds.add(c.getUserId()));
        Map<Long, String> names = userIds.isEmpty() ? Map.of() :
            userRepository.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, User::getFullName));

        Instant now = Instant.now();
        List<ContributionItem> items = active.stream()
            .map(c -> toContributionItem(c, names.getOrDefault(c.getUserId(), ""), canModifyContribution(me, c, now)))
            .toList();
        List<ContributionItem> trashedItems = trashed.stream()
            .map(c -> toContributionItem(c, names.getOrDefault(c.getUserId(), ""), true))
            .toList();

        Map<Long, BigDecimal> sumByUser = new HashMap<>();
        Map<Long, Long> countByUser = new HashMap<>();
        BigDecimal total = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (SavingsGoalContribution c : active) {
            sumByUser.merge(c.getUserId(), c.getAmount(), BigDecimal::add);
            countByUser.merge(c.getUserId(), 1L, Long::sum);
            total = total.add(c.getAmount());
        }
        List<MemberContributionTotal> memberTotals = sumByUser.entrySet().stream()
            .map(e -> new MemberContributionTotal(
                e.getKey(),
                names.getOrDefault(e.getKey(), ""),
                e.getValue().setScale(2, RoundingMode.HALF_UP),
                countByUser.getOrDefault(e.getKey(), 0L)
            ))
            .sorted((a, b) -> b.totalAmount().compareTo(a.totalAmount()))
            .toList();

        return new SavingsGoalContributionsResponse(items, trashedItems, memberTotals, total);
    }

    @Transactional
    public ContributionItem addGoalContribution(CurrentUser currentUser, Long familyId, Long goalId, CreateContributionRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        if ("VIEWER".equals(me.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot add savings contributions.");
        }

        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));
        if ("CANCELLED".equals(g.getStatus()) || "ARCHIVED".equals(g.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot add contributions to an archived or cancelled goal.");
        }

        BigDecimal amt = req.amount().setScale(2, RoundingMode.HALF_UP);
        SavingsGoalContribution c = new SavingsGoalContribution();
        c.setSavingsGoalId(g.getId());
        c.setFamilyId(familyId);
        c.setUserId(currentUser.userId());
        c.setAmount(amt);
        c.setContributedAt(req.contributedAt() != null ? req.contributedAt() : LocalDate.now());
        c.setNote(trimToNull(req.note()));
        c = contributionRepository.save(c);

        g.setCurrentAmount(g.getCurrentAmount().add(amt).setScale(2, RoundingMode.HALF_UP));
        if (g.getCurrentAmount().compareTo(g.getTargetAmount()) >= 0 && "ACTIVE".equals(g.getStatus())) {
            g.setStatus("COMPLETED");
        }
        savingsGoalRepository.save(g);

        String userName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_CONTRIBUTION_CREATED", "SAVINGS_GOAL_CONTRIBUTION", c.getId(), null, contribAuditJson(c), "SUCCESS", c.getNote());

        notifyFamilyMembers(
            familyId,
            currentUser.userId(),
            "SAVINGS_CONTRIBUTION",
            "Đóng góp mới vào mục tiêu tiết kiệm",
            (userName.isBlank() ? "Một thành viên" : userName) + " vừa đóng góp " + formatVnd(amt) + " vào mục tiêu \"" + g.getName() + "\".",
            "SAVINGS_GOAL",
            g.getId()
        );
        if (g.getTargetAmount() != null && g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0 && notificationService != null) {
            double pct = g.getCurrentAmount().multiply(BigDecimal.valueOf(100))
                .divide(g.getTargetAmount(), 1, RoundingMode.HALF_UP).doubleValue();
            Instant since = Instant.now().minus(365, ChronoUnit.DAYS);
            List<FamilyMember> activeMembers = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
            if (pct >= 100.0) {
                for (FamilyMember m : activeMembers) {
                    notificationService.createIfNotRecent(
                        m.getUserId(),
                        "SAVINGS_GOAL_100",
                        "Mục tiêu tiết kiệm đã hoàn thành 100%!",
                        "Chúc mừng! Gia đình đã đạt 100% mục tiêu \"" + g.getName() + "\" (" + formatVnd(g.getCurrentAmount()) + ").",
                        "SAVINGS_GOAL",
                        g.getId(),
                        since
                    );
                }
            } else if (pct >= 50.0) {
                for (FamilyMember m : activeMembers) {
                    notificationService.createIfNotRecent(
                        m.getUserId(),
                        "SAVINGS_GOAL_50",
                        "Mục tiêu tiết kiệm đạt mốc 50%",
                        "Mục tiêu \"" + g.getName() + "\" đã đi được nửa chặng đường (" + Math.round(pct) + "%).",
                        "SAVINGS_GOAL",
                        g.getId(),
                        since
                    );
                }
            }
        }
        return toContributionItem(c, userName, true);
    }

    @Transactional
    public ContributionItem updateGoalContribution(CurrentUser currentUser, Long familyId, Long goalId, Long contribId, UpdateContributionRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));
        SavingsGoalContribution c = contributionRepository.findByIdAndSavingsGoalIdAndFamilyIdAndDeletedAtIsNull(contribId, goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contribution not found."));

        if (!canModifyContribution(me, c, Instant.now())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the creator within 24 hours can edit this contribution.");
        }

        String beforeJson = contribAuditJson(c);
        BigDecimal oldAmount = c.getAmount();
        if (req.amount() != null) {
            c.setAmount(req.amount().setScale(2, RoundingMode.HALF_UP));
        }
        if (req.contributedAt() != null) {
            c.setContributedAt(req.contributedAt());
        }
        if (req.note() != null) {
            c.setNote(trimToNull(req.note()));
        }
        c = contributionRepository.save(c);

        BigDecimal delta = c.getAmount().subtract(oldAmount);
        if (delta.compareTo(BigDecimal.ZERO) != 0) {
            BigDecimal nextCurrent = g.getCurrentAmount().add(delta).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            g.setCurrentAmount(nextCurrent);
            savingsGoalRepository.save(g);
        }

        String userName = userRepository.findById(c.getUserId()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_CONTRIBUTION_UPDATED", "SAVINGS_GOAL_CONTRIBUTION", c.getId(), beforeJson, contribAuditJson(c), "SUCCESS", trimToNull(req.reason()));
        return toContributionItem(c, userName, true);
    }

    @Transactional
    public MessageResponse softDeleteGoalContribution(CurrentUser currentUser, Long familyId, Long goalId, Long contribId, String reason) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));
        SavingsGoalContribution c = contributionRepository.findByIdAndSavingsGoalIdAndFamilyIdAndDeletedAtIsNull(contribId, goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contribution not found."));

        if (!canModifyContribution(me, c, Instant.now())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the creator within 24 hours can delete this contribution.");
        }

        String beforeJson = contribAuditJson(c);
        c.setDeletedAt(Instant.now());
        contributionRepository.save(c);

        BigDecimal nextCurrent = g.getCurrentAmount().subtract(c.getAmount()).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        g.setCurrentAmount(nextCurrent);
        savingsGoalRepository.save(g);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_CONTRIBUTION_DELETED", "SAVINGS_GOAL_CONTRIBUTION", c.getId(), beforeJson, "{\"deleted\":true}", "SUCCESS", trimToNull(reason));
        return new MessageResponse("Contribution moved to trash.");
    }

    @Transactional
    public ContributionItem restoreGoalContribution(CurrentUser currentUser, Long familyId, Long goalId, Long contribId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        requireOwnerOrAdmin(me);

        SavingsGoal g = savingsGoalRepository.findByIdAndFamilyIdAndDeletedAtIsNull(goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savings goal not found."));
        SavingsGoalContribution c = contributionRepository.findByIdAndSavingsGoalIdAndFamilyIdAndDeletedAtIsNotNull(contribId, goalId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trashed contribution not found."));

        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, java.time.temporal.ChronoUnit.DAYS);
        if (c.getDeletedAt() == null || !c.getDeletedAt().isAfter(cutoff)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Trash retention period (30 days) has expired.");
        }

        c.setDeletedAt(null);
        c = contributionRepository.save(c);

        g.setCurrentAmount(g.getCurrentAmount().add(c.getAmount()).setScale(2, RoundingMode.HALF_UP));
        savingsGoalRepository.save(g);

        String userName = userRepository.findById(c.getUserId()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "SAVINGS_CONTRIBUTION_RESTORED", "SAVINGS_GOAL_CONTRIBUTION", c.getId(), "{\"deleted\":true}", contribAuditJson(c), "SUCCESS", null);
        return toContributionItem(c, userName, true);
    }

    private boolean canModifyContribution(FamilyMember me, SavingsGoalContribution c, Instant now) {
        if (me.isOwner() || me.hasAdminPrivilege()) return true;
        if (!Objects.equals(me.getUserId(), c.getUserId())) return false;
        return c.getCreatedAt() != null && c.getCreatedAt().plus(CONTRIBUTION_EDIT_HOURS, java.time.temporal.ChronoUnit.HOURS).isAfter(now);
    }

    private ContributionItem toContributionItem(SavingsGoalContribution c, String fullName, boolean canEdit) {
        return new ContributionItem(
            c.getId(), c.getSavingsGoalId(), c.getUserId(), fullName,
            c.getAmount(), c.getContributedAt(), c.getNote(), c.getCreatedAt(), c.getDeletedAt(), canEdit
        );
    }

    private String goalAuditJson(SavingsGoal g) {
        return "{\"name\":\"" + esc(g.getName()) + "\",\"target\":" + g.getTargetAmount()
            + ",\"current\":" + g.getCurrentAmount() + ",\"status\":\"" + esc(g.getStatus()) + "\"}";
    }

    private String contribAuditJson(SavingsGoalContribution c) {
        return "{\"amount\":" + c.getAmount() + ",\"date\":\"" + c.getContributedAt()
            + "\",\"note\":\"" + esc(c.getNote()) + "\"}";
    }

    private String esc(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private BudgetItem toBudgetItem(FamilyBudget b, String catName) {
        BigDecimal spent = transactionRepository.sumActiveExpensesForBudget(
            b.getFamilyId(), b.getCategoryId(), b.getStartDate(), b.getEndDate()
        );
        if (spent == null) spent = BigDecimal.ZERO;
        spent = spent.setScale(2, RoundingMode.HALF_UP);
        BigDecimal remaining = b.getLimitAmount().subtract(spent);
        BigDecimal usagePercent = b.getLimitAmount().compareTo(BigDecimal.ZERO) > 0
            ? spent.multiply(new BigDecimal("100")).divide(b.getLimitAmount(), 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        boolean warning = usagePercent.compareTo(b.getWarningPercent()) >= 0;
        boolean exceeded = spent.compareTo(b.getLimitAmount()) > 0;

        return new BudgetItem(
            b.getId(), b.getCategoryId(), catName, b.getName(),
            b.getLimitAmount(), spent, remaining, usagePercent, b.getWarningPercent(),
            warning, exceeded, b.getStartDate(), b.getEndDate(), b.getStatus()
        );
    }

    private SavingsGoalItem toSavingsGoalItem(SavingsGoal g) {
        BigDecimal pct = g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
            ? g.getCurrentAmount().multiply(new BigDecimal("100")).divide(g.getTargetAmount(), 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        return new SavingsGoalItem(
            g.getId(), g.getName(), g.getDescription(), g.getTargetAmount(),
            g.getCurrentAmount(), pct, g.getStartDate(), g.getTargetDate(), g.getStatus(), g.getDeletedAt()
        );
    }

    private List<ContributorItem> saveContributors(Long familyId, Long txId, List<ContributorInput> inputs) {
        if (inputs == null || inputs.isEmpty()) return List.of();
        Set<Long> seen = new HashSet<>();
        for (ContributorInput ci : inputs) {
            if (!seen.add(ci.userId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate contributor userId.");
            }
            if (familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, ci.userId(), "ACTIVE").isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Contributor must be an active member of this family.");
            }
        }
        List<TransactionContributor> entities = inputs.stream().map(ci -> {
            TransactionContributor c = new TransactionContributor();
            c.setTransactionId(txId);
            c.setUserId(ci.userId());
            c.setAmount(ci.amount().setScale(2, RoundingMode.HALF_UP));
            c.setNote(trimToNull(ci.note()));
            return c;
        }).toList();
        contributorRepository.saveAll(entities);

        Map<Long, String> names = userRepository.findAllById(seen).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));
        return entities.stream()
            .map(c -> new ContributorItem(c.getUserId(), names.getOrDefault(c.getUserId(), ""), c.getAmount(), c.getNote()))
            .toList();
    }

    private FinanceCategory validateCategoryForFamily(Long categoryId, Long familyId, String expectedType) {
        FinanceCategory cat = categoryRepository.findById(categoryId)
            .filter(FinanceCategory::isActive)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category not found."));
        boolean eligible = "SYSTEM".equals(cat.getSource()) || Objects.equals(cat.getFamilyId(), familyId);
        if (!eligible) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Category does not belong to this family.");
        }
        if (!expectedType.equals(cat.getType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category type does not match transaction type.");
        }
        return cat;
    }

    private FamilyMember requireActiveFamilyMember(Long familyId, Long userId) {
        familyRepository.findByIdAndStatusAndDeletedAtIsNull(familyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        return familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, userId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
    }

    private void requireOwnerOrAdmin(FamilyMember member) {
        if (!member.isOwner() && !member.hasAdminPrivilege()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER or ADMIN can perform this action.");
        }
    }

    private String normalizeType(String raw) {
        String t = raw.trim().toUpperCase();
        if (!"INCOME".equals(t) && !"EXPENSE".equals(t)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type must be INCOME or EXPENSE.");
        }
        return t;
    }

    private void evaluateBudgetAlerts(Long familyId, Long categoryId, LocalDate txDate) {
        if (notificationService == null && notificationEmailService == null) return;
        List<FamilyBudget> budgets = budgetRepository.findAllByFamilyIdOrderByStartDateDesc(familyId).stream()
            .filter(b -> "ACTIVE".equals(b.getStatus()) && b.getDeletedAt() == null)
            .toList();
        if (budgets.isEmpty()) return;

        for (FamilyBudget b : budgets) {
            if (b.getLimitAmount() == null || b.getLimitAmount().compareTo(BigDecimal.ZERO) <= 0) continue;
            if (txDate.isBefore(b.getStartDate()) || txDate.isAfter(b.getEndDate())) continue;
            if (b.getCategoryId() != null && !Objects.equals(b.getCategoryId(), categoryId)) continue;
            evaluateBudgetAlertForBudget(b, familyId);
        }
    }

    private void evaluateBudgetAlertForBudget(FamilyBudget b, Long familyId) {
        if (notificationService == null && notificationEmailService == null) return;
        if (b.getLimitAmount() == null || b.getLimitAmount().compareTo(BigDecimal.ZERO) <= 0) return;

        BudgetItem item = toBudgetItem(b, null);
        BigDecimal spent = item.spentAmount();
        double pct = item.usagePercent().doubleValue();
        int warnThreshold = b.getWarningPercent() != null ? b.getWarningPercent().intValue() : 80;
        boolean exceeded = item.exceeded() || pct >= 100.0;
        boolean warning = !exceeded && pct >= warnThreshold;
        if (!exceeded && !warning) return;

        List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        String familyName = familyRepository.findById(familyId).map(f -> f.getName()).orElse("Gia đình");
        String label = b.getName();
        String pctLabel = pct > 1000.0 ? ">100%" : (Math.round(pct) + "%");
        Instant inAppDedup = Instant.now().minus(1, ChronoUnit.MINUTES);
        Instant emailDedup = Instant.now().minus(24, ChronoUnit.HOURS);

        if (exceeded) {
            for (FamilyMember m : members) {
                boolean had24hAlert = notificationService != null && notificationService.hasRecent(
                    m.getUserId(), "FINANCE_BUDGET_EXCEEDED", "FINANCE_BUDGET", b.getId(), emailDedup
                );
                boolean created = notificationService != null && notificationService.createIfNotRecent(
                    m.getUserId(),
                    "FINANCE_BUDGET_EXCEEDED",
                    "Cảnh báo vượt hạn mức ngân sách (" + pctLabel + ")",
                    "Ngân sách \"" + label + "\" đã vượt hạn mức: đã chi " + formatVnd(spent) + " / " + formatVnd(b.getLimitAmount()) + ".",
                    "FINANCE_BUDGET",
                    b.getId(),
                    inAppDedup
                );
                if (created && !had24hAlert && notificationEmailService != null) {
                    userRepository.findById(m.getUserId()).ifPresent(u -> {
                        if (u.isEmailBudgetAlertsEnabled()) {
                            notificationEmailService.sendBudgetExceededEmail(
                                u.getEmail(), familyName, label, formatVnd(spent), formatVnd(b.getLimitAmount())
                            );
                        }
                    });
                }
            }
        } else {
            for (FamilyMember m : members) {
                if (notificationService != null) {
                    notificationService.createIfNotRecent(
                        m.getUserId(),
                        "FINANCE_BUDGET_80",
                        "Ngân sách sắp vượt hạn mức (" + pctLabel + ")",
                        "Ngân sách \"" + label + "\" đã sử dụng " + formatVnd(spent) + " / " + formatVnd(b.getLimitAmount()) + " (ngưỡng cảnh báo " + warnThreshold + "%).",
                        "FINANCE_BUDGET",
                        b.getId(),
                        inAppDedup
                    );
                }
            }
        }
    }

    private void notifyFamilyMembers(Long familyId, Long excludeUserId, String type, String title, String content, String refType, Long refId) {
        if (notificationService == null) return;
        List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        for (FamilyMember m : members) {
            if (Objects.equals(m.getUserId(), excludeUserId)) continue;
            notificationService.create(m.getUserId(), type, title, content, refType, refId);
        }
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) return "0 đ";
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
        nf.setMaximumFractionDigits(0);
        return nf.format(amount) + " đ";
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }
}
