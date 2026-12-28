package com.hometogether.family.repository;

import com.hometogether.family.entity.FamilyInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FamilyInvitationRepository extends JpaRepository<FamilyInvitation, Long> {
    Optional<FamilyInvitation> findByTokenHash(String tokenHash);
    Optional<FamilyInvitation> findByIdAndFamilyId(Long id, Long familyId);
    List<FamilyInvitation> findAllByFamilyIdAndStatusOrderByCreatedAtDesc(Long familyId, String status);

    @Query("""
        select i from FamilyInvitation i
        where i.status = 'PENDING'
          and (lower(i.invitedEmail) = lower(:email) or i.invitedUserId = :userId)
        order by i.createdAt desc
        """)
    List<FamilyInvitation> findPendingForUser(@Param("email") String email, @Param("userId") Long userId);
}
