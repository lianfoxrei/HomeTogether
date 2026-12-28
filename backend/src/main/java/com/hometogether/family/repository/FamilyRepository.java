package com.hometogether.family.repository;

import com.hometogether.family.entity.Family;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface FamilyRepository extends JpaRepository<Family, Long> {
    Optional<Family> findByIdAndStatusAndDeletedAtIsNull(Long id, String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Family f where f.id = :id and f.status = 'ACTIVE' and f.deletedAt is null")
    Optional<Family> findByIdForUpdate(@Param("id") Long id);
}
