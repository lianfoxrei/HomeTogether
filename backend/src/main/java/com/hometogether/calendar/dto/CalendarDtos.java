package com.hometogether.calendar.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class CalendarDtos {

    private CalendarDtos() {}

    public record CreateEventRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        @Size(max = 2000) String description,
        @Size(max = 255) String location,
        @NotNull Instant startAt,
        Instant endAt,
        boolean allDay,
        List<Long> participantUserIds
    ) {}

    public record UpdateEventRequest(
        @Size(min = 1, max = 200) String title,
        @Size(max = 2000) String description,
        @Size(max = 255) String location,
        Instant startAt,
        Instant endAt,
        Boolean allDay,
        List<Long> participantUserIds
    ) {}

    public record ParticipantItem(
        Long userId,
        String fullName,
        String responseStatus
    ) {}

    public record EventItem(
        Long id,
        String title,
        String description,
        String location,
        Instant startAt,
        Instant endAt,
        boolean allDay,
        Long createdBy,
        String createdByName,
        String status,
        List<ParticipantItem> participants,
        Instant createdAt,
        String eventType,
        boolean readOnly,
        Long relatedUserId
    ) {}
}
