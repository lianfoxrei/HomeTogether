package com.hometogether.auth.repository;

import com.hometogether.auth.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, Long> {
    Optional<UserSession> findByRefreshTokenHash(String refreshTokenHash);
    Optional<UserSession> findByPreviousRefreshTokenHash(String previousRefreshTokenHash);
    Optional<UserSession> findByIdAndUserId(Long id, Long userId);
    List<UserSession> findAllByUserIdAndRevokedAtIsNull(Long userId);
    List<UserSession> findAllByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByLastSeenAtDesc(Long userId, Instant now);
    long countByUserIdAndRevokedAtIsNullAndExpiresAtAfter(Long userId, Instant now);
}
