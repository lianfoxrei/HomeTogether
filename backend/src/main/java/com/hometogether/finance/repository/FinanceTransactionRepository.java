package com.hometogether.finance.repository;

import com.hometogether.finance.entity.FinanceTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FinanceTransactionRepository extends JpaRepository<FinanceTransaction, Long> {

    Optional<FinanceTransaction> findByIdAndFamilyIdAndDeletedAtIsNull(Long id, Long familyId);
    Optional<FinanceTransaction> findByIdAndFamilyIdAndDeletedAtIsNotNull(Long id, Long familyId);
    List<FinanceTransaction> findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(Long familyId);
    void deleteAllByDeletedAtBefore(Instant cutoff);

    boolean existsByCategoryId(Long categoryId);
    long countByCategoryId(Long categoryId);

    @Query("""
        select t from FinanceTransaction t
        where t.familyId = :familyId
          and t.deletedAt is null
          and (:type is null or t.type = :type)
          and (:categoryId is null or t.categoryId = :categoryId)
          and (:createdBy is null or t.createdBy = :createdBy)
          and (:status is null or t.status = :status)
          and (:fromDate is null or t.transactionDate >= :fromDate)
          and (:toDate is null or t.transactionDate <= :toDate)
          and (
              :query is null
              or lower(t.title) like lower(concat('%', :query, '%'))
              or lower(coalesce(t.description, '')) like lower(concat('%', :query, '%'))
              or exists (
                  select c from FinanceCategory c
                  where c.id = t.categoryId
                    and lower(c.name) like lower(concat('%', :query, '%'))
              )
          )
        order by t.transactionDate desc, t.createdAt desc, t.id desc
        """)
    Page<FinanceTransaction> findFiltered(
        @Param("familyId") Long familyId,
        @Param("type") String type,
        @Param("categoryId") Long categoryId,
        @Param("createdBy") Long createdBy,
        @Param("status") String status,
        @Param("fromDate") LocalDate fromDate,
        @Param("toDate") LocalDate toDate,
        @Param("query") String query,
        Pageable pageable
    );

    @Query("""
        select t from FinanceTransaction t
        where t.familyId = :familyId
          and t.deletedAt is null
          and t.status = 'ACTIVE'
          and t.transactionDate >= :fromDate
          and t.transactionDate <= :toDate
        """)
    List<FinanceTransaction> findActiveInPeriod(
        @Param("familyId") Long familyId,
        @Param("fromDate") LocalDate fromDate,
        @Param("toDate") LocalDate toDate
    );

    @Query("""
        select coalesce(sum(t.amount), 0) from FinanceTransaction t
        where t.familyId = :familyId
          and t.deletedAt is null
          and t.status = 'ACTIVE'
          and t.type = 'EXPENSE'
          and (:categoryId is null or t.categoryId = :categoryId)
          and t.transactionDate >= :startDate
          and t.transactionDate <= :endDate
        """)
    BigDecimal sumActiveExpensesForBudget(
        @Param("familyId") Long familyId,
        @Param("categoryId") Long categoryId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );
    @Query("""
        select count(t) from FinanceTransaction t
        where t.familyId = :familyId
          and t.deletedAt is null
          and t.status = 'ACTIVE'
          and t.type = 'EXPENSE'
          and (:categoryId is null or t.categoryId = :categoryId)
          and t.transactionDate >= :startDate
          and t.transactionDate <= :endDate
        """)
    long countActiveExpensesForBudget(
        @Param("familyId") Long familyId,
        @Param("categoryId") Long categoryId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );
}
