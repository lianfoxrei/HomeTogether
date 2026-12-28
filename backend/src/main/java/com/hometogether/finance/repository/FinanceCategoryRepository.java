package com.hometogether.finance.repository;

import com.hometogether.finance.entity.FinanceCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FinanceCategoryRepository extends JpaRepository<FinanceCategory, Long> {

    @Query("""
        select c from FinanceCategory c
        where c.active = true
          and (c.source = 'SYSTEM' or c.familyId = :familyId)
        order by c.source asc, c.type asc, c.name asc, c.id asc
        """)
    List<FinanceCategory> findAvailableForFamily(@Param("familyId") Long familyId);

    List<FinanceCategory> findAllByFamilyIdAndSourceAndActiveFalseOrderByUpdatedAtDesc(Long familyId, String source);

    @Query("""
        select count(c) > 0 from FinanceCategory c
        where c.active = true
          and c.type = :type
          and lower(trim(c.name)) = lower(trim(:name))
          and (c.source = 'SYSTEM' or c.familyId = :familyId)
          and (:excludeId is null or c.id <> :excludeId)
        """)
    boolean existsDuplicateActiveName(
        @Param("familyId") Long familyId,
        @Param("type") String type,
        @Param("name") String name,
        @Param("excludeId") Long excludeId
    );

    @Query("""
        select count(c) > 0 from FinanceCategory c
        where c.type = :type
          and lower(trim(c.name)) = lower(trim(:name))
          and (c.source = 'SYSTEM' or c.familyId = :familyId)
          and (:excludeId is null or c.id <> :excludeId)
        """)
    boolean existsDuplicateNameIncludingArchived(
        @Param("familyId") Long familyId,
        @Param("type") String type,
        @Param("name") String name,
        @Param("excludeId") Long excludeId
    );

    boolean existsBySource(String source);
}
