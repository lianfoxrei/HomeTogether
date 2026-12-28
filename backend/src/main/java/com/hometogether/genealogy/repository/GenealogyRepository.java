package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.Genealogy;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface GenealogyRepository extends JpaRepository<Genealogy, Long> {
    Optional<Genealogy> findByIdAndStatusAndDeletedAtIsNull(Long id, String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from Genealogy g where g.id = :id and g.status = 'ACTIVE' and g.deletedAt is null")
    Optional<Genealogy> findByIdForUpdate(@Param("id") Long id);
}
