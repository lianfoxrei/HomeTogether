package com.hometogether.ai.service;

import com.hometogether.ai.service.AiAssistantService.ChatRequest;
import com.hometogether.ai.service.AiAssistantService.ChatResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.calendar.repository.FamilyEventRepository;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.finance.repository.FamilyBudgetRepository;
import com.hometogether.finance.repository.FinanceTransactionRepository;
import com.hometogether.finance.repository.SavingsGoalRepository;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyPersonRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.genealogy.repository.GenealogyVoteRepository;
import com.hometogether.memory.repository.MemoryRepository;
import com.hometogether.task.repository.FamilyTaskRepository;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiAssistantServiceTest {

    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private FinanceTransactionRepository transactionRepository;
    @Mock private FamilyBudgetRepository budgetRepository;
    @Mock private SavingsGoalRepository savingsGoalRepository;
    @Mock private FamilyTaskRepository taskRepository;
    @Mock private FamilyEventRepository eventRepository;
    @Mock private MemoryRepository memoryRepository;
    @Mock private GenealogyFamilyRepository genealogyFamilyRepository;
    @Mock private GenealogyRepository genealogyRepository;
    @Mock private GenealogyPersonRepository genealogyPersonRepository;
    @Mock private GenealogyVoteRepository genealogyVoteRepository;

    private AiAssistantService service;

    @BeforeEach
    void setUp() {
        service = new AiAssistantService(
            familyRepository, familyMemberRepository, transactionRepository,
            budgetRepository, savingsGoalRepository, taskRepository, eventRepository,
            memoryRepository, genealogyFamilyRepository, genealogyRepository,
            genealogyPersonRepository, genealogyVoteRepository
        );
    }

    @Test
    void guestChat_blocksPrivateQueriesAndGuidesSignIn() {
        ChatResponse res = service.chat(null, new ChatRequest("Xem chi tiêu gia đình tôi", null, "vi"));
        assertThat(res.mode()).isEqualTo("GUEST");
        assertThat(res.scopedFamilyName()).isNull();
        assertThat(res.reply()).containsIgnoringCase("chưa đăng nhập");
    }

    @Test
    void authenticatedChat_refusesWriteCommands() {
        ChatResponse res = service.chat(
            new CurrentUser(11L, "u@example.com", 1L),
            new ChatRequest("Hãy xóa hộ giao dịch hôm qua", 5L, "vi")
        );
        assertThat(res.mode()).isEqualTo("AUTHENTICATED_READONLY");
        assertThat(res.reply()).containsIgnoringCase("Read-Only");
    }

    @Test
    void authenticatedChat_enforcesFamilyIsolationWith403() {
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(99L, 11L, "ACTIVE"))
            .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.chat(
            new CurrentUser(11L, "u@example.com", 1L),
            new ChatRequest("Tóm tắt tài chính", 99L, "vi")
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void authenticatedChat_rejectsOffTopicQueries() {
        Family fam = new Family();
        ReflectionTestUtils.setField(fam, "id", 5L);
        fam.setName("Gia đình Minh");
        FamilyMember fm = new FamilyMember();
        fm.setFamilyId(5L);
        fm.setUserId(11L);
        fm.setStatus("ACTIVE");

        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(5L, 11L, "ACTIVE")).thenReturn(Optional.of(fm));
        when(familyRepository.findById(5L)).thenReturn(Optional.of(fam));
        when(familyMemberRepository.countByFamilyIdAndStatus(5L, "ACTIVE")).thenReturn(3L);
        when(transactionRepository.findAll()).thenReturn(List.of());
        when(budgetRepository.findAllByFamilyIdAndDeletedAtIsNullOrderByStartDateDesc(5L)).thenReturn(List.of());
        when(savingsGoalRepository.findAllByFamilyIdAndDeletedAtIsNullOrderByCreatedAtDesc(5L)).thenReturn(List.of());
        when(taskRepository.findAllByDeletedAtIsNullAndStatusIn(any())).thenReturn(List.of());
        when(eventRepository.findInRange(eq(5L), any(), any())).thenReturn(List.of());
        when(memoryRepository.findAllByDeletedAtIsNullAndStatusOrderByMemoryDateDescCreatedAtDesc("ACTIVE")).thenReturn(List.of());
        when(genealogyFamilyRepository.findAllByFamilyIdInAndStatus(List.of(5L), "ACTIVE")).thenReturn(List.of());

        ChatResponse res = service.chat(
            new CurrentUser(11L, "u@example.com", 1L),
            new ChatRequest("Dự đoán giá bitcoin hôm nay", 5L, "vi")
        );
        assertThat(res.scopedFamilyName()).isEqualTo("Gia đình Minh");
        assertThat(res.reply()).contains("HomeTogether");
    }
}
