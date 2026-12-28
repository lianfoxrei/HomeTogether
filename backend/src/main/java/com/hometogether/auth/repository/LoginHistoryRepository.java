package com.hometogether.auth.repository;

import com.hometogether.auth.entity.LoginHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface LoginHistoryRepository extends JpaRepository<LoginHistory, Long> {

    @Query("""
        select lh from LoginHistory lh
        where lh.userId = :userId
          and (:outcome is null or lh.outcome = :outcome)
          and (:loginMethod is null or lh.loginMethod = :loginMethod)
        order by lh.occurredAt desc, lh.id desc
        """)
    Page<LoginHistory> findFilteredByUserId(
        @Param("userId") Long userId,
        @Param("outcome") String outcome,
        @Param("loginMethod") String loginMethod,
        Pageable pageable
    );

    @Query("""
        select lh from LoginHistory lh
        where lh.userId = :userId
          and (:outcome is null or lh.outcome = :outcome)
          and (:loginMethod is null or lh.loginMethod = :loginMethod)
          and (lh.occurredAt < :cursorOccurredAt or (lh.occurredAt = :cursorOccurredAt and lh.id < :cursorId))
        order by lh.occurredAt desc, lh.id desc
        """)
    List<LoginHistory> findFilteredByUserIdAfterCursor(
        @Param("userId") Long userId,
        @Param("outcome") String outcome,
        @Param("loginMethod") String loginMethod,
        @Param("cursorOccurredAt") Instant cursorOccurredAt,
        @Param("cursorId") Long cursorId,
        Pageable pageable
    );

    boolean existsByUserIdAndOutcome(Long userId, String outcome);

    boolean existsByUserIdAndOutcomeAndDeviceId(Long userId, String outcome, String deviceId);

    boolean existsByUserIdAndOutcomeAndDeviceName(Long userId, String outcome, String deviceName);
}
