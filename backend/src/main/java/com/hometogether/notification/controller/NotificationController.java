package com.hometogether.notification.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.notification.dto.NotificationDtos.NotificationListResponse;
import com.hometogether.notification.service.NotificationService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public NotificationListResponse list(
        @AuthenticationPrincipal CurrentUser currentUser,
        @RequestParam(defaultValue = "false") boolean unreadOnly,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "15") int size,
        @RequestParam(required = false) Instant cursorCreatedAt,
        @RequestParam(required = false) Long cursorId
    ) {
        return notificationService.list(currentUser, unreadOnly, page, size, cursorCreatedAt, cursorId);
    }

    @PatchMapping("/{id}/read")
    public MessageResponse markRead(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long id
    ) {
        return notificationService.markRead(currentUser, id);
    }

    @PostMapping("/read-all")
    public MessageResponse markAllRead(@AuthenticationPrincipal CurrentUser currentUser) {
        return notificationService.markAllRead(currentUser);
    }
}
