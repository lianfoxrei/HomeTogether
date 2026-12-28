package com.hometogether.notification.service;

import com.hometogether.auth.security.CurrentUser;
import com.hometogether.notification.entity.Notification;
import com.hometogether.notification.repository.NotificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock private NotificationRepository notificationRepository;
    private NotificationService service;
    private CurrentUser userA;

    @BeforeEach
    void setUp() {
        service = new NotificationService(notificationRepository);
        userA = new CurrentUser(1L, "a@example.com", 10L);
    }

    @Test
    void markRead_rejectsAnotherUsersNotificationWith404() {
        when(notificationRepository.findByIdAndUserId(99L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.markRead(userA, 99L))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(e -> ((ResponseStatusException) e).getStatusCode())
            .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void markAllRead_marksOnlyUnreadForCurrentUser() {
        Notification n = new Notification();
        n.setUserId(1L);
        n.setRead(false);
        when(notificationRepository.findAllByUserIdAndReadFalse(1L)).thenReturn(List.of(n));

        service.markAllRead(userA);

        assertThat(n.isRead()).isTrue();
        assertThat(n.getReadAt()).isNotNull();
        verify(notificationRepository).saveAll(List.of(n));
    }

    @Test
    void createIfNotRecent_skipsDuplicateWithinWindow() {
        Instant since = Instant.parse("2026-12-17T00:00:00Z");
        when(notificationRepository.existsByUserIdAndTypeAndReferenceTypeAndReferenceIdAndCreatedAtAfter(
            1L, "FINANCE_BUDGET_80", "FINANCE_BUDGET", 5L, since
        )).thenReturn(true);

        boolean created = service.createIfNotRecent(1L, "FINANCE_BUDGET_80", "Title", "Body", "FINANCE_BUDGET", 5L, since);

        assertThat(created).isFalse();
        verify(notificationRepository, never()).save(any());
    }

    @Test
    void emailService_buildsValidIcsAndGoogleCalendarUrl() {
        NotificationEmailService emailService = new NotificationEmailService(null, "", "", "", "no-reply@hometogether.vn", true, "http://localhost:5173");
        NotificationEmailService.DigestCalendarItem item = new NotificationEmailService.DigestCalendarItem(
            "Lịch gia đình · Hôm nay",
            "Sinh nhật Bà Nội",
            "Cả nhà tụ họp lúc 18h",
            Instant.parse("2026-12-20T11:00:00Z"),
            Instant.parse("2026-12-20T13:00:00Z"),
            "Nhà nội"
        );

        String ics = emailService.buildIcsCalendar(List.of(item));
        String gcal = emailService.buildGoogleCalendarUrl(item);

        assertThat(ics).contains("BEGIN:VCALENDAR", "BEGIN:VEVENT", "SUMMARY:Sinh nhật Bà Nội", "DTSTART:20261220T110000Z", "END:VCALENDAR");
        assertThat(gcal).startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE");
        assertThat(gcal).contains("20261220T110000Z%2F20261220T130000Z");
    }
}
