package com.hometogether.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.calendar.entity.FamilyEvent;
import com.hometogether.calendar.repository.FamilyEventRepository;
import com.hometogether.family.entity.Family;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.entity.FamilyBudget;
import com.hometogether.finance.entity.FinanceCategory;
import com.hometogether.finance.entity.FinanceTransaction;
import com.hometogether.finance.entity.SavingsGoal;
import com.hometogether.finance.repository.FamilyBudgetRepository;
import com.hometogether.finance.repository.FinanceCategoryRepository;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.finance.repository.SavingsGoalRepository;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyVoteRepository;
import com.hometogether.memory.repository.MemoryRepository;
import com.hometogether.task.entity.FamilyTask;
import com.hometogether.task.repository.FamilyTaskRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.text.NumberFormat;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;

/**
 * Read-only HomeTogether AI Assistant.
 * - Unauthenticated (Guest): answers ONLY about HomeTogether platform info, sign-up, sign-in, OTP, and forgot password.
 * - Authenticated: strictly read-only guidance + live snapshot of ONLY the user's active family (strict family isolation).
 * - Never mutates any database state.
 */
@Service
public class AiAssistantService {

    public record ChatRequest(
        @NotBlank @Size(max = 1000) String message,
        Long familyId,
        String lang
    ) {}

    public record ChatResponse(
        String reply,
        String mode,
        String scopedFamilyName,
        List<String> suggestions
    ) {}

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FinanceTransactionRepository transactionRepository;
    private final FamilyBudgetRepository budgetRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final FamilyTaskRepository taskRepository;
    private final FamilyEventRepository eventRepository;
    private final MemoryRepository memoryRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final GenealogyRepository genealogyRepository;
    private final GenealogyPersonRepository genealogyPersonRepository;
    private final GenealogyVoteRepository genealogyVoteRepository;

    @Autowired(required = false)
    private FinanceCategoryRepository financeCategoryRepository;

    @Value("${app.ai.api-base-url:}")
    private String aiApiBaseUrl;

    @Value("${app.ai.api-key:}")
    private String aiApiKey;

    @Value("${app.ai.model:gpt-4o-mini}")
    private String aiModel;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public AiAssistantService(
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        FinanceTransactionRepository transactionRepository,
        FamilyBudgetRepository budgetRepository,
        SavingsGoalRepository savingsGoalRepository,
        FamilyTaskRepository taskRepository,
        FamilyEventRepository eventRepository,
        MemoryRepository memoryRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        GenealogyRepository genealogyRepository,
        GenealogyPersonRepository genealogyPersonRepository,
        GenealogyVoteRepository genealogyVoteRepository
    ) {
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.taskRepository = taskRepository;
        this.eventRepository = eventRepository;
        this.memoryRepository = memoryRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.genealogyRepository = genealogyRepository;
        this.genealogyPersonRepository = genealogyPersonRepository;
        this.genealogyVoteRepository = genealogyVoteRepository;
    }

    @Transactional(readOnly = true)
    public ChatResponse chat(CurrentUser currentUser, ChatRequest req) {
        String lang = normalizeLang(req.lang());
        String msg = req.message().trim();

        if (currentUser == null) {
            return handleGuestChat(msg, lang);
        }
        return handleAuthenticatedChat(currentUser, msg, req.familyId(), lang);
    }

    private ChatResponse handleGuestChat(String msg, String lang) {
        String lower = msg.toLowerCase(Locale.ROOT);
        boolean isEn = "en".equals(lang);

        List<String> suggestions = isEn
            ? List.of("What is HomeTogether?", "How to register an account?", "How to reset forgotten password?", "How to sign in with Google?")
            : List.of("HomeTogether có tính năng gì?", "Hướng dẫn đăng ký tài khoản", "Cách khôi phục quên mật khẩu", "Đăng nhập bằng Google như thế nào?");

        if (aiApiKey != null && !aiApiKey.isBlank()) {
            String guestPrompt = "You are HomeTogether's Guest Assistant. Respond concisely in language '" + lang + "'. "
                + "STRICT RULES: (1) The user is NOT signed in. ONLY answer about HomeTogether features (Family Finance, Memories, Genealogy) "
                + "and how to Register (/register with 6-digit OTP & terms checkbox), Sign In (/login via Email/Password or Google), "
                + "or Forgot Password (/forgot-password -> /forgot-password/verify-otp -> /reset-password). "
                + "(2) NEVER access or fabricate private user/family data. (3) Politely refuse unrelated topics.";
            String llmReply = callLlm(guestPrompt, msg);
            if (llmReply != null && !llmReply.isBlank()) {
                return new ChatResponse(llmReply, "GUEST", null, suggestions);
            }
        }

        if (containsAny(lower, "đăng ký", "register", "sign up", "tạo tài khoản", "otp", "xác thực")) {
            String reply = isEn
                ? "To register on HomeTogether:\n1. Go to the Register page (/register).\n2. Enter your full name, email, and password (at least 8 characters), then re-enter password.\n3. Tick the Terms of Service & Privacy Policy checkbox.\n4. Click Register — a 6-digit OTP code is sent to your email. Enter the OTP right on the same page to activate your account."
                : "Hướng dẫn đăng ký tài khoản HomeTogether:\n1. Mở trang Đăng ký (/register).\n2. Nhập Họ tên, Email, Mật khẩu (tối thiểu 8 ký tự) và Nhập lại mật khẩu.\n3. Tích chọn đồng ý với Chính sách bảo mật & Quy định sử dụng dịch vụ.\n4. Bấm Đăng ký — mã OTP 6 số sẽ gửi về email của bạn. Nhập mã OTP ngay trên trang để kích hoạt tài khoản.";
            return new ChatResponse(reply, "GUEST", null, suggestions);
        }

        if (containsAny(lower, "quên mật khẩu", "forgot", "reset password", "đổi mật khẩu", "mất mật khẩu")) {
            String reply = isEn
                ? "To recover a forgotten password:\n1. Click 'Forgot password' on the Sign-in page (/forgot-password).\n2. Enter your registered email to receive a 6-digit OTP.\n3. Enter the OTP on the verification step (/forgot-password/verify-otp).\n4. Set your new password (/reset-password) and sign in again."
                : "Hướng dẫn lấy lại mật khẩu:\n1. Tại trang Đăng nhập, bấm 'Quên mật khẩu' (/forgot-password).\n2. Nhập email đã đăng ký để nhận mã OTP 6 số.\n3. Nhập mã OTP ở bước xác thực (/forgot-password/verify-otp).\n4. Tạo mật khẩu mới (/reset-password) và đăng nhập lại.";
            return new ChatResponse(reply, "GUEST", null, suggestions);
        }

        if (containsAny(lower, "đăng nhập", "login", "sign in", "google", "duy trì")) {
            String reply = isEn
                ? "You can sign in at /login using:\n• Email & Password (optional 'Keep me signed in' checkbox).\n• Google Sign-In button.\nNote: After 5 consecutive wrong password attempts, your account is temporarily locked for 15 minutes for security."
                : "Bạn có thể đăng nhập tại /login bằng:\n• Email & Mật khẩu (có thể tick 'Duy trì đăng nhập').\n• Nút Đăng nhập bằng Google.\nLưu ý bảo mật: Nếu nhập sai mật khẩu 5 lần liên tiếp, tài khoản sẽ tạm khóa 15 phút để bảo vệ an toàn.";
            return new ChatResponse(reply, "GUEST", null, suggestions);
        }

        if (containsAny(lower, "home", "hometogether", "tính năng", "giới thiệu", "web", "là gì", "feature", "about", "bảo mật", "privacy", "điều khoản", "terms", "chào", "hello", "xin chào")
            || lower.equals("hi") || lower.startsWith("hi ")) {
            String reply = isEn
                ? "Welcome to HomeTogether! HomeTogether is a private family-life platform with 3 core pillars:\n• Family & Finance: shared income/expense tracking, budgets, savings goals, calendar & tasks.\n• Memories: private & family photo/video albums with strict visibility control.\n• Genealogy: visual family tree, multi-family linking, and transparent consensus voting.\nSign in to unlock your family's read-only assistant!"
                : "Chào bạn! HomeTogether là nền tảng gắn kết gia đình gồm 3 phân hệ chính:\n• Gia đình & Tài chính: quản lý thu chi, ngân sách, mục tiêu tiết kiệm, lịch trình và công việc chung.\n• Ký ức gia đình: lưu giữ album ảnh/video với quyền riêng tư rõ ràng.\n• Gia phả đồng thuận: phả đồ trực quan, liên kết nhiều gia đình và biểu quyết minh bạch.\nHãy đăng nhập để mình hỗ trợ tra cứu dữ liệu gia đình của bạn nhé!";
            return new ChatResponse(reply, "GUEST", null, suggestions);
        }

        // Reject out-of-scope or private data requests when not signed in
        String fallback = isEn
            ? "You are currently not signed in. I can only share general information about HomeTogether and guide you through Registration, Sign-in, or Password Recovery. Please sign in to view your family's Finance, Heritage, or Daily Life insights."
            : "Bạn chưa đăng nhập nên mình chỉ có thể giới thiệu về HomeTogether và hướng dẫn Đăng ký, Đăng nhập hoặc Quên mật khẩu. Vui lòng đăng nhập để tra cứu thông tin Tài chính, Di sản và Sinh hoạt của gia đình bạn nhé!";
        return new ChatResponse(fallback, "GUEST", null, suggestions);
    }

    private ChatResponse handleAuthenticatedChat(CurrentUser currentUser, String msg, Long familyId, String lang) {
        String lower = msg.toLowerCase(Locale.ROOT);
        boolean isEn = "en".equals(lang);

        // Enforce strict read-only policy: refuse write/edit/delete commands
        if (containsAny(lower, "xóa hộ", "xóa giúp", "sửa hộ", "sửa giúp", "thêm hộ", "tạo hộ", "cập nhật giúp", "delete my", "edit my", "update my", "create a transaction", "remove member")) {
            String roMsg = isEn
                ? "I operate in strict Read-Only mode for your family's safety — I cannot create, edit, or delete data. I can read your active family's summary and guide you to the right screen to make the change yourself!"
                : "Mình chỉ hoạt động ở chế độ Đọc & Hướng dẫn (Read-Only) để đảm bảo an toàn dữ liệu gia đình — mình không thể trực tiếp thêm, sửa hay xóa dữ liệu. Bạn hãy thao tác trực tiếp trên màn hình tương ứng, mình có thể chỉ đường chi tiết cho bạn!";
            return new ChatResponse(roMsg, "AUTHENTICATED_READONLY", null, defaultAuthSuggestions(isEn));
        }

        // Enforce strict family isolation
        Family scopedFamily = null;
        if (familyId != null) {
            familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, currentUser.userId(), "ACTIVE")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only query data for your active family."));
            scopedFamily = familyRepository.findById(familyId).filter(f -> f.getDeletedAt() == null).orElse(null);
        }

        if (scopedFamily == null) {
            String noFam = isEn
                ? "You haven't selected an active Family yet. Go to Families (/app/families) to create or join a Family, then ask me about your Finance, Calendar/Tasks, Memories, or Genealogy!"
                : "Bạn chưa chọn gia đình đang hoạt động. Hãy vào mục Gia đình (/app/families) để tạo mới hoặc tham gia bằng mã mời, sau đó hỏi mình về Tài chính, Sinh hoạt hay Di sản của gia đình nhé!";
            return new ChatResponse(noFam, "AUTHENTICATED_READONLY", null, defaultAuthSuggestions(isEn));
        }

        FamilySnapshot snap = buildReadOnlyFamilySnapshot(scopedFamily);

        // Reject clearly off-topic questions outside HomeTogether business domain
        if (containsAny(lower, "thời tiết", "weather", "viết code", "write code", "bóng đá", "football", "chứng khoán", "crypto", "bitcoin", "chính trị", "politics", "nấu ăn", "recipe")) {
            String offTopic = isEn
                ? "I only assist with HomeTogether topics (Finance, Daily Life, Memories, Genealogy) for your current family (" + scopedFamily.getName() + ")."
                : "Mình chỉ hỗ trợ các nghiệp vụ trên HomeTogether (Tài chính, Sinh hoạt, Ký ức, Gia phả) trong phạm vi gia đình hiện tại (" + scopedFamily.getName() + ").";
            return new ChatResponse(offTopic, "AUTHENTICATED_READONLY", scopedFamily.getName(), defaultAuthSuggestions(isEn));
        }

        // Optional LLM enhancement if AI_API_KEY (with optional custom AI_API_BASE_URL) is configured
        if (aiApiKey != null && !aiApiKey.isBlank()) {
            String llmReply = tryLlmReply(msg, lang, snap);
            if (llmReply != null && !llmReply.isBlank()) {
                return new ChatResponse(llmReply, "AUTHENTICATED_READONLY", scopedFamily.getName(), defaultAuthSuggestions(isEn));
            }
        }

        // Deterministic Read-Only Domain Responder using live scoped family snapshot
        String reply = buildDomainReply(lower, isEn, snap);
        return new ChatResponse(reply, "AUTHENTICATED_READONLY", scopedFamily.getName(), defaultAuthSuggestions(isEn));
    }

    private record FamilySnapshot(
        String familyName,
        int memberCount,
        BigDecimal monthIncome,
        BigDecimal monthExpense,
        int activeBudgetCount,
        int savingsGoalCount,
        BigDecimal savingsSavedTotal,
        int pendingTasks,
        int overdueTasks,
        int upcomingEvents,
        long memoryCount,
        int linkedGenealogyCount,
        long totalGenealogyPersons,
        long openVoteCount,
        List<String> expenseCategories,
        List<String> incomeCategories,
        String monthExpenseByCategorySummary
    ) {}

    private FamilySnapshot buildReadOnlyFamilySnapshot(Family family) {
        Long fid = family.getId();
        int memberCount = (int) familyMemberRepository.countByFamilyIdAndStatus(fid, "ACTIVE");

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate monthStart = today.withDayOfMonth(1);
        List<FinanceTransaction> txns = transactionRepository
            .findAll().stream()
            .filter(t -> fid.equals(t.getFamilyId()) && t.getDeletedAt() == null && "POSTED".equals(t.getStatus()))
            .toList();
        List<FinanceCategory> categories = financeCategoryRepository == null
            ? List.of()
            : financeCategoryRepository.findAvailableForFamily(fid);
        java.util.Map<Long, String> catNameById = new java.util.HashMap<>();
        List<String> expenseCategories = new java.util.ArrayList<>();
        List<String> incomeCategories = new java.util.ArrayList<>();
        for (FinanceCategory c : categories) {
            catNameById.put(c.getId(), c.getName());
            if ("EXPENSE".equalsIgnoreCase(c.getType())) expenseCategories.add(c.getName());
            else if ("INCOME".equalsIgnoreCase(c.getType())) incomeCategories.add(c.getName());
        }

        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;
        java.util.Map<String, BigDecimal> expByCat = new java.util.LinkedHashMap<>();
        for (FinanceTransaction t : txns) {
            if (t.getTransactionDate() != null && !t.getTransactionDate().isBefore(monthStart)) {
                if ("INCOME".equals(t.getType())) {
                    income = income.add(t.getAmount());
                } else if ("EXPENSE".equals(t.getType())) {
                    expense = expense.add(t.getAmount());
                    String cName = t.getCategoryId() != null ? catNameById.getOrDefault(t.getCategoryId(), "Khác") : "Khác";
                    expByCat.merge(cName, t.getAmount(), BigDecimal::add);
                }
            }
        }
        String expByCatSummary = expByCat.entrySet().stream()
            .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
            .limit(8)
            .map(e -> e.getKey() + ": " + e.getValue().toPlainString())
            .collect(java.util.stream.Collectors.joining(", "));

        List<FamilyBudget> budgets = budgetRepository.findAllByFamilyIdAndDeletedAtIsNullOrderByStartDateDesc(fid);
        int activeBudgets = (int) budgets.stream()
            .filter(b -> b.getStartDate() != null && b.getEndDate() != null
                && !today.isBefore(b.getStartDate()) && !today.isAfter(b.getEndDate()))
            .count();

        List<SavingsGoal> goals = savingsGoalRepository.findAllByFamilyIdAndDeletedAtIsNullOrderByCreatedAtDesc(fid);
        BigDecimal savedTotal = goals.stream()
            .map(g -> g.getCurrentAmount() == null ? BigDecimal.ZERO : g.getCurrentAmount())
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Instant now = Instant.now();
        List<FamilyTask> tasks = taskRepository.findAllByDeletedAtIsNullAndStatusIn(List.of("TODO", "IN_PROGRESS")).stream()
            .filter(t -> fid.equals(t.getFamilyId()))
            .toList();
        int pendingTasks = tasks.size();
        int overdueTasks = (int) tasks.stream()
            .filter(t -> t.getDueAt() != null && t.getDueAt().isBefore(now))
            .count();

        Instant in14Days = now.plus(14, ChronoUnit.DAYS);
        List<FamilyEvent> events = eventRepository.findInRange(fid, now, in14Days);
        int upcomingEvents = events.size();

        long memoryCount = memoryRepository.findAllByDeletedAtIsNullAndStatusOrderByMemoryDateDescCreatedAtDesc("ACTIVE").stream()
            .filter(m -> fid.equals(m.getFamilyId()) && !"PRIVATE".equals(m.getVisibility()))
            .count();

        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByFamilyIdInAndStatus(List.of(fid), "ACTIVE");
        List<Long> gids = links.stream()
            .map(GenealogyFamily::getGenealogyId)
            .filter(gid -> genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(gid, "ACTIVE").isPresent())
            .distinct()
            .toList();
        long totalPersons = 0;
        long openVotes = 0;
        for (Long gid : gids) {
            totalPersons += genealogyPersonRepository
                .findAllByGenealogyIdAndDeletedAtIsNullAndMergedIntoPersonIdIsNullOrderByBirthDateAscFullNameAsc(gid).size();
            openVotes += genealogyVoteRepository.findAllByGenealogyIdAndStatus(gid, "OPEN").size();
        }

        return new FamilySnapshot(
            family.getName(), memberCount, income, expense, activeBudgets,
            goals.size(), savedTotal, pendingTasks, overdueTasks, upcomingEvents,
            memoryCount, gids.size(), totalPersons, openVotes,
            expenseCategories, incomeCategories, expByCatSummary
        );
    }

    private String buildDomainReply(String lower, boolean isEn, FamilySnapshot s) {
        NumberFormat nf = NumberFormat.getNumberInstance(isEn ? Locale.US : Locale.forLanguageTag("vi-VN"));
        String incStr = nf.format(s.monthIncome());
        String expStr = nf.format(s.monthExpense());
        String netStr = nf.format(s.monthIncome().subtract(s.monthExpense()));
        String savStr = nf.format(s.savingsSavedTotal());

        if (containsAny(lower, "tài chính", "chi tiêu", "thu nhập", "ngân sách", "tiết kiệm", "tiền", "finance", "budget", "saving", "expense", "income")) {
            return isEn
                ? String.format(
                    "Finance snapshot for %s (current month, read-only):\n• Income: %s\n• Expense: %s\n• Net balance: %s\n• Active budgets: %d\n• Savings goals: %d (total saved: %s)\nTo add or review entries, open Finance -> Transactions, Budgets, or Savings Goals.",
                    s.familyName(), incStr, expStr, netStr, s.activeBudgetCount(), s.savingsGoalCount(), savStr
                )
                : String.format(
                    "Tình hình Tài chính tháng này của %s (chỉ đọc):\n• Tổng thu: %s đ\n• Tổng chi: %s đ\n• Chênh lệch: %s đ\n• Ngân sách đang chạy: %d\n• Mục tiêu tiết kiệm: %d (đã tích lũy: %s đ)\nBạn có thể vào mục Giao dịch, Ngân sách hoặc Tiết kiệm ở thanh bên để xem chi tiết.",
                    s.familyName(), incStr, expStr, netStr, s.activeBudgetCount(), s.savingsGoalCount(), savStr
                );
        }

        if (containsAny(lower, "di sản", "gia phả", "phả đồ", "ký ức", "album", "biểu quyết", "genealogy", "heritage", "memory", "memories", "vote")) {
            return isEn
                ? String.format(
                    "Heritage & Genealogy snapshot for %s (read-only):\n• Family memories: %d\n• Linked genealogies: %d (%d recorded persons)\n• Open consensus votes: %d\nTip: Open Genealogy (/app/genealogy) to explore the tree, albums, or cast your family's ballot.",
                    s.familyName(), s.memoryCount(), s.linkedGenealogyCount(), s.totalGenealogyPersons(), s.openVoteCount()
                )
                : String.format(
                    "Thông tin Di sản & Gia phả của %s (chỉ đọc):\n• Ký ức gia đình: %d bài\n• Gia phả đã liên kết: %d gia phả (%d nhân vật trên phả đồ)\n• Cuộc biểu quyết đang mở: %d\nBạn có thể mở mục Gia phả (/app/genealogy) hoặc Ký ức (/app/memories) để xem chi tiết.",
                    s.familyName(), s.memoryCount(), s.linkedGenealogyCount(), s.totalGenealogyPersons(), s.openVoteCount()
                );
        }

        if (containsAny(lower, "sinh hoạt", "công việc", "lịch", "sự kiện", "thành viên", "task", "calendar", "event", "member", "quá hạn")) {
            return isEn
                ? String.format(
                    "Daily Life snapshot for %s (read-only):\n• Active members: %d\n• Pending tasks: %d (%d overdue)\n• Upcoming events (next 14 days): %d\nOpen Calendar (/app/calendar) or Tasks (/app/tasks) to coordinate with your family.",
                    s.familyName(), s.memberCount(), s.pendingTasks(), s.overdueTasks(), s.upcomingEvents()
                )
                : String.format(
                    "Tình hình Sinh hoạt của %s (chỉ đọc):\n• Thành viên đang hoạt động: %d người\n• Công việc chưa hoàn thành: %d (trong đó %d việc quá hạn)\n• Sự kiện sắp tới (14 ngày tới): %d\nBạn có thể mở Lịch (/app/calendar) hoặc Công việc (/app/tasks) để theo dõi chi tiết.",
                    s.familyName(), s.memberCount(), s.pendingTasks(), s.overdueTasks(), s.upcomingEvents()
                );
        }

        return isEn
            ? String.format(
                "Overview of %s (read-only):\n• Finance (this month): Income %s | Expense %s | %d active budgets\n• Daily Life: %d members | %d pending tasks (%d overdue) | %d upcoming events\n• Heritage: %d memories | %d linked genealogies (%d persons, %d open votes)\nAsk me specifically about Finance, Daily Life, or Genealogy!",
                s.familyName(), incStr, expStr, s.activeBudgetCount(), s.memberCount(), s.pendingTasks(), s.overdueTasks(), s.upcomingEvents(), s.memoryCount(), s.linkedGenealogyCount(), s.totalGenealogyPersons(), s.openVoteCount()
            )
            : String.format(
                "Tổng quan gia đình %s (chỉ đọc):\n• Tài chính tháng này: Thu %s đ | Chi %s đ | %d ngân sách đang chạy\n• Sinh hoạt: %d thành viên | %d việc chưa xong (%d quá hạn) | %d sự kiện sắp tới\n• Di sản: %d ký ức | %d gia phả (%d nhân vật, %d biểu quyết mở)\nBạn muốn hỏi chi tiết về Tài chính, Sinh hoạt hay Di sản?",
                s.familyName(), incStr, expStr, s.activeBudgetCount(), s.memberCount(), s.pendingTasks(), s.overdueTasks(), s.upcomingEvents(), s.memoryCount(), s.linkedGenealogyCount(), s.totalGenealogyPersons(), s.openVoteCount()
            );
    }

    private String tryLlmReply(String userMessage, String lang, FamilySnapshot s) {
        String expCats = s.expenseCategories().isEmpty() ? "(none)" : String.join(", ", s.expenseCategories());
        String incCats = s.incomeCategories().isEmpty() ? "(none)" : String.join(", ", s.incomeCategories());
        String expBreakdown = (s.monthExpenseByCategorySummary() == null || s.monthExpenseByCategorySummary().isBlank())
            ? "none yet this month"
            : s.monthExpenseByCategorySummary();
        String systemPrompt = "You are HomeTogether's smart, warm, read-only Family Advisor & Assistant. Respond clearly and practically in language '" + lang + "'. "
            + "RULES: "
            + "(1) You assist ONLY with HomeTogether & family-life topics for family '" + s.familyName() + "': "
            + "family finance planning, budgeting, saving strategies (e.g. how to save a target amount from a monthly income), expense optimization, "
            + "daily tasks/calendar, family memories, and genealogy. "
            + "(2) CRITICAL FOR FINANCE ADVICE: When giving budgeting, expense-allocation, or savings advice (for example 'thu nhập 30tr làm sao tiết kiệm 15tr'), "
            + "you MUST build the plan directly using the family's ACTUAL HomeTogether categories listed below (allocate concrete VND amounts/percentages to those real categories, "
            + "highlight which categories to cap with HomeTogether Budgets and which to track with Savings Goals). "
            + "(3) Strictly Read-Only: never claim to modify/create/delete database records; guide the user to the corresponding HomeTogether screen instead. "
            + "(4) Never mention or leak any other family's data. "
            + "(5) Politely refuse clearly unrelated topics (coding, politics, sports betting, crypto trading, weather). "
            + "FAMILY DATA SNAPSHOT (" + s.familyName() + "): "
            + "members=" + s.memberCount()
            + ", monthIncome=" + s.monthIncome() + " VND"
            + ", monthExpense=" + s.monthExpense() + " VND"
            + ", activeBudgets=" + s.activeBudgetCount()
            + ", savingsGoals=" + s.savingsGoalCount() + " (saved=" + s.savingsSavedTotal() + " VND)"
            + ", expenseCategoriesInApp=[" + expCats + "]"
            + ", incomeCategoriesInApp=[" + incCats + "]"
            + ", thisMonthExpenseByCategory={" + expBreakdown + "}"
            + ", pendingTasks=" + s.pendingTasks() + " (overdue=" + s.overdueTasks() + ")"
            + ", upcomingEvents14d=" + s.upcomingEvents()
            + ", memories=" + s.memoryCount()
            + ", linkedGenealogies=" + s.linkedGenealogyCount()
            + ", genealogyPersons=" + s.totalGenealogyPersons()
            + ", openVotes=" + s.openVoteCount() + ".";
        return callLlm(systemPrompt, userMessage);
    }

    /**
     * Supports BOTH:
     * 1. Custom OpenAI-compatible API Base URL + Bearer Key (OpenAI, OpenRouter, DeepSeek, proxy, etc.)
     * 2. Native Google Gemini API (when baseUrl is blank or points to generativelanguage.googleapis.com)
     */
    private String callLlm(String systemPrompt, String userMessage) {
        try {
            String key = aiApiKey == null ? "" : aiApiKey.trim();
            if (key.isEmpty()) return null;
            String baseUrl = aiApiBaseUrl == null ? "" : aiApiBaseUrl.trim();
            String model = (aiModel == null || aiModel.isBlank()) ? "gpt-4o-mini" : aiModel.trim();
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build();

            boolean isGeminiNative = baseUrl.isEmpty() || baseUrl.contains("generativelanguage.googleapis.com");
            if (isGeminiNative) {
                String gModel = model.startsWith("gemini") ? model : "gemini-2.0-flash";
                String endpoint = baseUrl.isEmpty()
                    ? "https://generativelanguage.googleapis.com/v1beta/models/" + gModel + ":generateContent?key=" + key
                    : (baseUrl.contains(":generateContent")
                        ? (baseUrl.contains("key=") ? baseUrl : baseUrl + (baseUrl.contains("?") ? "&" : "?") + "key=" + key)
                        : baseUrl.replaceAll("/+$", "") + "/models/" + gModel + ":generateContent?key=" + key);

                String body = objectMapper.writeValueAsString(
                    java.util.Map.of("contents", List.of(
                        java.util.Map.of("parts", List.of(
                            java.util.Map.of("text", systemPrompt + "\n\nUser: " + userMessage)
                        ))
                    ))
                );
                HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
                HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() == 200) {
                    JsonNode root = objectMapper.readTree(response.body());
                    String txt = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
                    if (!txt.isBlank()) return txt.trim();
                }
                return null;
            }

            // OpenAI-compatible Chat Completions endpoint
            String cleanBase = baseUrl.replaceAll("/+$", "");
            String endpoint = cleanBase.endsWith("/chat/completions") ? cleanBase : cleanBase + "/chat/completions";
            String body = objectMapper.writeValueAsString(
                java.util.Map.of(
                    "model", model,
                    "temperature", 0.3,
                    "messages", List.of(
                        java.util.Map.of("role", "system", "content", systemPrompt),
                        java.util.Map.of("role", "user", "content", userMessage)
                    )
                )
            );
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(25))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + key)
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(response.body());
                String txt = root.path("choices").path(0).path("message").path("content").asText("");
                if (!txt.isBlank()) return txt.trim();
            }
        } catch (Exception ignored) {
            // fallback to deterministic domain responder
        }
        return null;
    }

    private static List<String> defaultAuthSuggestions(boolean isEn) {
        return isEn
            ? List.of("Monthly finance summary", "Pending tasks & upcoming events", "Genealogy & memories overview")
            : List.of("Tóm tắt tài chính tháng này", "Công việc & lịch sắp tới", "Tổng quan di sản & gia phả");
    }

    private static boolean containsAny(String text, String... keywords) {
        for (String k : keywords) {
            if (text.contains(k)) return true;
        }
        return false;
    }

    private static String normalizeLang(String lang) {
        if (lang == null || lang.isBlank()) return "vi";
        String l = lang.trim().toLowerCase(Locale.ROOT);
        if (l.startsWith("en")) return "en";
        if (l.startsWith("ja")) return "ja";
        if (l.startsWith("zh")) return "zh-CN";
        return "vi";
    }
}
