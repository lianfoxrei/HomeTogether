package com.hometogether.calendar.repository;

import com.hometogether.calendar.entity.FamilyEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface FamilyEventRepository extends JpaRepository<FamilyEvent, Long> {

    Optional<FamilyEvent> findByIdAndFamilyIdAndDeletedAtIsNull(Long id, Long familyId);
    Optional<FamilyEvent> findByIdAndFamilyIdAndDeletedAtIsNotNull(Long id, Long familyId);
    List<FamilyEvent> findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(Long familyId);
    void deleteAllByDeletedAtBefore(Instant cutoff);

    @Query("""
        select e from FamilyEvent e
        where e.familyId = :familyId
          and e.deletedAt is null
          and e.status = 'ACTIVE'
          and (:fromAt is null or e.startAt >= :fromAt)
          and (:toAt is null or e.startAt <= :toAt)
        order by e.startAt asc, e.id asc
        """)
    List<FamilyEvent> findInRange(
        @Param("familyId") Long familyId,
        @Param("fromAt") Instant fromAt,
        @Param("toAt") Instant toAt
    );

    List<FamilyEvent> findAllByDeletedAtIsNullAndStatusAndStartAtBetween(String status, Instant fromAt, Instant toAt);
}
