package com.hometogether.notification.dto;

import java.time.Instant;
import java.util.List;

public final class NotificationDtos {

    private NotificationDtos() {}

    public record NotificationItem(
        Long id,
        String title,
        String content,
        String type,
        String referenceType,
        Long referenceId,
        boolean read,
        Instant readAt,
        Instant createdAt
    ) {}

    public record NotificationListResponse(
        List<NotificationItem> items,
        long unreadCount,
        int page,
        int size,
        long totalElements,
        int totalPages
    ) {}
}
