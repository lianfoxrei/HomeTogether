package com.hometogether.family.repository;

import com.hometogether.family.entity.FamilyInviteLink;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FamilyInviteLinkRepository extends JpaRepository<FamilyInviteLink, Long> {
    Optional<FamilyInviteLink> findByTokenHash(String tokenHash);
    Optional<FamilyInviteLink> findByCodeIgnoreCaseAndRevokedAtIsNull(String code);
    Optional<FamilyInviteLink> findByIdAndFamilyId(Long id, Long familyId);
    List<FamilyInviteLink> findAllByFamilyIdAndRevokedAtIsNullOrderByCreatedAtDesc(Long familyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from FamilyInviteLink l where l.id = :id")
    Optional<FamilyInviteLink> findByIdForUpdate(@Param("id") Long id);
}
