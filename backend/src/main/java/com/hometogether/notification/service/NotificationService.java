package com.hometogether.notification.service;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.notification.dto.NotificationDtos.*;
import com.hometogether.notification.entity.Notification;
import com.hometogether.notification.repository.NotificationRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void create(Long userId, String type, String title, String content, String refType, Long refId) {
        if (userId == null) return;
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        n.setTitle(title);
        n.setContent(content);
        n.setReferenceType(refType);
        n.setReferenceId(refId);
        n.setRead(false);
        notificationRepository.save(n);
    }

    @Transactional(readOnly = true)
    public boolean hasRecent(Long userId, String type, String refType, Long refId, Instant since) {
        if (userId == null) return false;
        return notificationRepository.existsByUserIdAndTypeAndReferenceTypeAndReferenceIdAndCreatedAtAfter(
            userId, type, refType, refId, since
        );
    }

    @Transactional
    public boolean createIfNotRecent(
        Long userId,
        String type,
        String title,
        String content,
        String refType,
        Long refId,
        Instant since
    ) {
        if (userId == null) return false;
        if (notificationRepository.existsByUserIdAndTypeAndReferenceTypeAndReferenceIdAndCreatedAtAfter(
            userId, type, refType, refId, since
        )) {
            return false;
        }
        create(userId, type, title, content, refType, refId);
        return true;
    }

    @Transactional(readOnly = true)
    public NotificationListResponse list(CurrentUser currentUser, boolean unreadOnly, int page, int size) {
        return list(currentUser, unreadOnly, page, size, null, null);
    }

    @Transactional(readOnly = true)
    public NotificationListResponse list(
        CurrentUser currentUser,
        boolean unreadOnly,
        int page,
        int size,
        Instant cursorCreatedAt,
        Long cursorId
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        long unreadCount = notificationRepository.countByUserIdAndReadFalse(currentUser.userId());

        if (cursorCreatedAt != null && cursorId != null) {
            PageRequest limit = PageRequest.of(0, safeSize);
            List<Notification> rows = unreadOnly
                ? notificationRepository.findUnreadByUserIdAfterCursor(currentUser.userId(), cursorCreatedAt, cursorId, limit)
                : notificationRepository.findAllByUserIdAfterCursor(currentUser.userId(), cursorCreatedAt, cursorId, limit);
            List<NotificationItem> items = rows.stream().map(this::toItem).toList();
            return new NotificationListResponse(items, unreadCount, 0, safeSize, items.size(), items.size() < safeSize ? 1 : 2);
        }

        PageRequest pageable = PageRequest.of(safePage, safeSize);
        Page<Notification> result = unreadOnly
            ? notificationRepository.findAllByUserIdAndReadFalseOrderByCreatedAtDescIdDesc(currentUser.userId(), pageable)
            : notificationRepository.findAllByUserIdOrderByCreatedAtDescIdDesc(currentUser.userId(), pageable);

        List<NotificationItem> items = result.getContent().stream().map(this::toItem).toList();

        return new NotificationListResponse(
            items,
            unreadCount,
            result.getNumber(),
            result.getSize(),
            result.getTotalElements(),
            result.getTotalPages()
        );
    }

    private NotificationItem toItem(Notification n) {
        return new NotificationItem(
            n.getId(),
            n.getTitle(),
            n.getContent(),
            n.getType(),
            n.getReferenceType(),
            n.getReferenceId(),
            n.isRead(),
            n.getReadAt(),
            n.getCreatedAt()
        );
    }

    @Transactional
    public MessageResponse markRead(CurrentUser currentUser, Long notificationId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, currentUser.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found."));
        if (!n.isRead()) {
            n.setRead(true);
            n.setReadAt(Instant.now());
            notificationRepository.save(n);
        }
        return new MessageResponse("Notification marked as read.");
    }

    @Transactional
    public MessageResponse markAllRead(CurrentUser currentUser) {
        List<Notification> unread = notificationRepository.findAllByUserIdAndReadFalse(currentUser.userId());
        Instant now = Instant.now();
        for (Notification n : unread) {
            n.setRead(true);
            n.setReadAt(now);
        }
        notificationRepository.saveAll(unread);
        return new MessageResponse("All notifications marked as read.");
    }
}
