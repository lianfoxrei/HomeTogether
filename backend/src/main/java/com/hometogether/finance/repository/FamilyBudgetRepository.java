package com.hometogether.finance.repository;

import com.hometogether.finance.entity.FamilyBudget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FamilyBudgetRepository extends JpaRepository<FamilyBudget, Long> {
    List<FamilyBudget> findAllByFamilyIdOrderByStartDateDesc(Long familyId);
    List<FamilyBudget> findAllByFamilyIdAndDeletedAtIsNullOrderByStartDateDesc(Long familyId);
    List<FamilyBudget> findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(Long familyId);
    List<FamilyBudget> findAllByStatusAndEndDateBetween(String status, LocalDate from, LocalDate to);
    Optional<FamilyBudget> findByIdAndFamilyId(Long id, Long familyId);
    Optional<FamilyBudget> findByIdAndFamilyIdAndDeletedAtIsNotNull(Long id, Long familyId);
    void deleteAllByDeletedAtBefore(Instant cutoff);
    boolean existsByCategoryId(Long categoryId);
    long countByCategoryId(Long categoryId);

    @Query("""
        select count(b) > 0 from FamilyBudget b
        where b.familyId = :familyId
          and b.deletedAt is null
          and b.status = 'ACTIVE'
          and b.categoryId = :categoryId
          and b.startDate <= :endDate
          and b.endDate >= :startDate
        """)
    boolean existsOverlappingCategoryBudget(
        @Param("familyId") Long familyId,
        @Param("categoryId") Long categoryId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    @Query("""
        select count(b) > 0 from FamilyBudget b
        where b.familyId = :familyId
          and b.deletedAt is null
          and b.status = 'ACTIVE'
          and b.categoryId is null
          and b.startDate <= :endDate
          and b.endDate >= :startDate
        """)
    boolean existsOverlappingGeneralBudget(
        @Param("familyId") Long familyId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );
    @Query("""
        select count(b) > 0 from FamilyBudget b
        where b.familyId = :familyId
          and b.deletedAt is null
          and b.status = 'ACTIVE'
          and b.categoryId = :categoryId
          and b.id <> :excludeId
          and b.startDate <= :endDate
          and b.endDate >= :startDate
        """)
    boolean existsOverlappingCategoryBudgetExcludingId(
        @Param("familyId") Long familyId,
        @Param("categoryId") Long categoryId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate,
        @Param("excludeId") Long excludeId
    );

    @Query("""
        select count(b) > 0 from FamilyBudget b
        where b.familyId = :familyId
          and b.deletedAt is null
          and b.status = 'ACTIVE'
          and b.categoryId is null
          and b.id <> :excludeId
          and b.startDate <= :endDate
          and b.endDate >= :startDate
        """)
    boolean existsOverlappingGeneralBudgetExcludingId(
        @Param("familyId") Long familyId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate,
        @Param("excludeId") Long excludeId
    );
}
