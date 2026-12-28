package com.hometogether.audit.repository;

import com.hometogether.audit.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    Page<AuditLog> findAllByScopeTypeAndScopeIdOrderByCreatedAtDescIdDesc(String scopeType, Long scopeId, Pageable pageable);

    @Query("""
        select a from AuditLog a
        where a.scopeType = :scopeType
          and a.scopeId = :scopeId
          and (a.createdAt < :cursorCreatedAt or (a.createdAt = :cursorCreatedAt and a.id < :cursorId))
        order by a.createdAt desc, a.id desc
        """)
    List<AuditLog> findAllByScopeAfterCursor(
        @Param("scopeType") String scopeType,
        @Param("scopeId") Long scopeId,
        @Param("cursorCreatedAt") Instant cursorCreatedAt,
        @Param("cursorId") Long cursorId,
        Pageable pageable
    );

    @Query("""
        select a from AuditLog a
        where a.scopeType = :scopeType
          and a.scopeId = :scopeId
          and (upper(a.action) not like 'MEMORY_PRIVATE_%' or a.actorUserId = :viewerUserId)
        order by a.createdAt desc, a.id desc
        """)
    Page<AuditLog> findVisibleFamilyLogs(
        @Param("scopeType") String scopeType,
        @Param("scopeId") Long scopeId,
        @Param("viewerUserId") Long viewerUserId,
        Pageable pageable
    );

    @Query("""
        select a from AuditLog a
        where a.scopeType = :scopeType
          and a.scopeId = :scopeId
          and (upper(a.action) not like 'MEMORY_PRIVATE_%' or a.actorUserId = :viewerUserId)
          and (a.createdAt < :cursorCreatedAt or (a.createdAt = :cursorCreatedAt and a.id < :cursorId))
        order by a.createdAt desc, a.id desc
        """)
    List<AuditLog> findVisibleFamilyLogsAfterCursor(
        @Param("scopeType") String scopeType,
        @Param("scopeId") Long scopeId,
        @Param("viewerUserId") Long viewerUserId,
        @Param("cursorCreatedAt") Instant cursorCreatedAt,
        @Param("cursorId") Long cursorId,
        Pageable pageable
    );

    @Query("""
        select a from AuditLog a
        where a.scopeType = :scopeType
          and a.scopeId = :scopeId
          and upper(a.action) not like 'FINANCE_%'
          and upper(a.action) not like 'SAVINGS_%'
          and upper(a.action) not like 'BUDGET_%'
          and upper(a.action) not like 'FAMILY_TASK_%'
          and upper(a.action) not like 'TASK_%'
          and upper(a.action) not like 'FAMILY_EVENT_%'
          and upper(a.action) not like 'EVENT_%'
          and upper(a.action) not like 'MEMORY_%'
        order by a.createdAt desc, a.id desc
        """)
    Page<AuditLog> findFamilyGovernanceLogs(
        @Param("scopeType") String scopeType,
        @Param("scopeId") Long scopeId,
        Pageable pageable
    );

    @Query("""
        select a from AuditLog a
        where a.scopeType = :scopeType
          and a.scopeId = :scopeId
          and upper(a.action) not like 'FINANCE_%'
          and upper(a.action) not like 'SAVINGS_%'
          and upper(a.action) not like 'BUDGET_%'
          and upper(a.action) not like 'FAMILY_TASK_%'
          and upper(a.action) not like 'TASK_%'
          and upper(a.action) not like 'FAMILY_EVENT_%'
          and upper(a.action) not like 'EVENT_%'
          and upper(a.action) not like 'MEMORY_%'
          and (a.createdAt < :cursorCreatedAt or (a.createdAt = :cursorCreatedAt and a.id < :cursorId))
        order by a.createdAt desc, a.id desc
        """)
    List<AuditLog> findFamilyGovernanceLogsAfterCursor(
        @Param("scopeType") String scopeType,
        @Param("scopeId") Long scopeId,
        @Param("cursorCreatedAt") Instant cursorCreatedAt,
        @Param("cursorId") Long cursorId,
        Pageable pageable
    );
}
