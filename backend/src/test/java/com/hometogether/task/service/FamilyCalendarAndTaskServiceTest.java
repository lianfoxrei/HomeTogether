package com.hometogether.task.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.calendar.dto.CalendarDtos.CreateEventRequest;
import com.hometogether.calendar.dto.CalendarDtos.EventItem;
import com.hometogether.calendar.repository.EventParticipantRepository;
import com.hometogether.calendar.repository.FamilyEventRepository;
import com.hometogether.calendar.service.FamilyCalendarService;
import com.hometogether.family.entity.Family;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.task.dto.TaskDtos.*;
import com.hometogether.task.entity.FamilyTask;
import com.hometogether.task.repository.FamilyTaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FamilyCalendarAndTaskServiceTest {

    @Mock private FamilyRepository familyRepository;
    @Mock private FamilyMemberRepository familyMemberRepository;
    @Mock private FamilyTaskRepository taskRepository;
    @Mock private FamilyEventRepository eventRepository;
    @Mock private EventParticipantRepository participantRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditService auditService;

    private FamilyTaskService taskService;
    private FamilyCalendarService calendarService;
    private Family family;

    @BeforeEach
    void setUp() {
        taskService = new FamilyTaskService(
            familyRepository, familyMemberRepository, taskRepository, userRepository, auditService
        );
        calendarService = new FamilyCalendarService(
            familyRepository, familyMemberRepository, eventRepository, participantRepository, userRepository, auditService
        );
        family = new Family();
        ReflectionTestUtils.setField(family, "id", 10L);
        family.setStatus("ACTIVE");
    }

    @Test
    void createTask_rejectsViewerWith403() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 2L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 2L, "VIEWER", false)));

        assertThatThrownBy(() -> taskService.createTask(
            new CurrentUser(2L, "v@example.com", 1L), 10L, new CreateTaskRequest("Dọn nhà", null, null, null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void createTask_rejectsOutsiderAssigneeWith400() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 999L, "ACTIVE"))
            .thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.createTask(
            new CurrentUser(1L, "o@example.com", 1L), 10L, new CreateTaskRequest("Mua gạo", null, 999L, null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void updateTask_setsCompletedAtWhenCompleted() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));

        FamilyTask task = new FamilyTask();
        ReflectionTestUtils.setField(task, "id", 8L);
        task.setFamilyId(10L);
        task.setCreatedBy(1L);
        task.setAssignedTo(3L);
        task.setTitle("Đổ rác");
        task.setStatus("TODO");
        when(taskRepository.findByIdAndFamilyIdAndDeletedAtIsNull(8L, 10L)).thenReturn(Optional.of(task));
        when(taskRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        TaskItem updated = taskService.updateTask(
            new CurrentUser(3L, "m@example.com", 1L), 10L, 8L,
            new UpdateTaskRequest(null, null, null, null, null, null, "COMPLETED", null, null)
        );

        assertThat(updated.status()).isEqualTo("COMPLETED");
        assertThat(updated.completedAt()).isNotNull();
        assertThat(updated.overdue()).isFalse();
    }

    @Test
    void updateTask_blocksAssigneeEditingTitleAndMarksPastDueOverdue() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));

        FamilyTask task = new FamilyTask();
        ReflectionTestUtils.setField(task, "id", 9L);
        task.setFamilyId(10L);
        task.setCreatedBy(1L);
        task.setAssignedTo(3L);
        task.setTitle("Đóng tiền điện");
        task.setDueAt(Instant.now().minusSeconds(3600));
        task.setStatus("TODO");
        when(taskRepository.findByIdAndFamilyIdAndDeletedAtIsNull(9L, 10L)).thenReturn(Optional.of(task));

        assertThatThrownBy(() -> taskService.updateTask(
            new CurrentUser(3L, "m@example.com", 1L), 10L, 9L,
            new UpdateTaskRequest("Sửa tên trái phép", null, null, null, null, null, null, null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);

        when(taskRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        TaskItem inProg = taskService.updateTask(
            new CurrentUser(3L, "m@example.com", 1L), 10L, 9L,
            new UpdateTaskRequest(null, null, null, null, null, null, "IN_PROGRESS", null, null)
        );
        assertThat(inProg.overdue()).isTrue();
        assertThat(inProg.canEdit()).isFalse();
    }

    @Test
    void createTask_supportsMultipleAssignees() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 3L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 3L, "MEMBER", false)));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 4L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 4L, "MEMBER", false)));
        when(taskRepository.save(any())).thenAnswer(inv -> {
            FamilyTask t = inv.getArgument(0);
            ReflectionTestUtils.setField(t, "id", 55L);
            return t;
        });

        User u3 = new User();
        ReflectionTestUtils.setField(u3, "id", 3L);
        u3.setFullName("An");
        User u4 = new User();
        ReflectionTestUtils.setField(u4, "id", 4L);
        u4.setFullName("Bình");
        when(userRepository.findAllById(any())).thenReturn(List.of(u3, u4));

        TaskItem item = taskService.createTask(
            new CurrentUser(1L, "o@example.com", 1L), 10L,
            new CreateTaskRequest("Dọn sân", null, null, List.of(3L, 4L), null, "HIGH", null)
        );
        assertThat(item.assignedToIds()).containsExactly(3L, 4L);
        assertThat(item.assignedToNames()).containsExactly("An", "Bình");
    }

    @Test
    void createEvent_rejectsViewerWith403() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 2L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 2L, "VIEWER", false)));

        CreateEventRequest req = new CreateEventRequest(
            "Sinh nhật", null, "Nhà", Instant.now(), null, false, List.of()
        );

        assertThatThrownBy(() -> calendarService.createEvent(new CurrentUser(2L, "v@example.com", 1L), 10L, req))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void listEvents_mergesVirtualBirthdaysAndRespectsPrivacyFlags() {
        when(familyRepository.findByIdAndStatusAndDeletedAtIsNull(10L, "ACTIVE")).thenReturn(Optional.of(family));
        when(familyMemberRepository.findByFamilyIdAndUserIdAndStatus(10L, 1L, "ACTIVE"))
            .thenReturn(Optional.of(member(10L, 1L, "OWNER", true)));
        when(eventRepository.findInRange(any(), any(), any())).thenReturn(List.of());
        when(familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(10L, "ACTIVE"))
            .thenReturn(List.of(member(10L, 1L, "OWNER", true), member(10L, 2L, "MEMBER", false), member(10L, 3L, "MEMBER", false)));

        User u1 = new User();
        ReflectionTestUtils.setField(u1, "id", 1L);
        u1.setFullName("Mẹ Lan");
        u1.setDateOfBirth(LocalDate.of(1975, 12, 20));
        u1.setShowBirthdayToFamily(true);
        u1.setHideBirthYear(true);

        User u2 = new User();
        ReflectionTestUtils.setField(u2, "id", 2L);
        u2.setFullName("Bố Hùng");
        u2.setDateOfBirth(LocalDate.of(1972, 12, 25));
        u2.setShowBirthdayToFamily(false);

        User u3 = new User();
        ReflectionTestUtils.setField(u3, "id", 3L);
        u3.setFullName("Con Minh");
        u3.setDateOfBirth(LocalDate.of(2000, 12, 10));
        u3.setShowBirthdayToFamily(true);
        u3.setHideBirthYear(false);

        when(userRepository.findAllById(List.of(1L, 2L, 3L))).thenReturn(List.of(u1, u2, u3));

        List<EventItem> items = calendarService.listEvents(new CurrentUser(1L, "o@example.com", 1L), 10L, null, null, 2026, 12);

        assertThat(items).hasSize(2);
        assertThat(items).allMatch(e -> "BIRTHDAY".equals(e.eventType()) && e.readOnly());
        assertThat(items.get(0).title()).contains("Con Minh");
        assertThat(items.get(0).description()).contains("26");
        assertThat(items.get(1).title()).contains("Mẹ Lan");
        assertThat(items.get(1).description()).contains("20/12").doesNotContain("1975");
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
