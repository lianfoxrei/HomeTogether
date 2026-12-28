package com.hometogether.notification.repository;

import com.hometogether.notification.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    Page<Notification> findAllByUserIdOrderByCreatedAtDescIdDesc(Long userId, Pageable pageable);
    Page<Notification> findAllByUserIdAndReadFalseOrderByCreatedAtDescIdDesc(Long userId, Pageable pageable);

    @Query("""
        select n from Notification n
        where n.userId = :userId
          and (n.createdAt < :cursorCreatedAt or (n.createdAt = :cursorCreatedAt and n.id < :cursorId))
        order by n.createdAt desc, n.id desc
        """)
    List<Notification> findAllByUserIdAfterCursor(
        @Param("userId") Long userId,
        @Param("cursorCreatedAt") Instant cursorCreatedAt,
        @Param("cursorId") Long cursorId,
        Pageable pageable
    );

    @Query("""
        select n from Notification n
        where n.userId = :userId
          and n.read = false
          and (n.createdAt < :cursorCreatedAt or (n.createdAt = :cursorCreatedAt and n.id < :cursorId))
        order by n.createdAt desc, n.id desc
        """)
    List<Notification> findUnreadByUserIdAfterCursor(
        @Param("userId") Long userId,
        @Param("cursorCreatedAt") Instant cursorCreatedAt,
        @Param("cursorId") Long cursorId,
        Pageable pageable
    );

    Optional<Notification> findByIdAndUserId(Long id, Long userId);
    List<Notification> findAllByUserIdAndReadFalse(Long userId);
    long countByUserIdAndReadFalse(Long userId);
    boolean existsByUserIdAndTypeAndReferenceTypeAndReferenceIdAndCreatedAtAfter(
        Long userId,
        String type,
        String referenceType,
        Long referenceId,
        Instant after
    );
}
