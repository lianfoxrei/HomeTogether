package com.hometogether.family.repository;

import com.hometogether.family.entity.FamilyMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FamilyMemberRepository extends JpaRepository<FamilyMember, Long> {
    List<FamilyMember> findAllByUserIdAndStatus(Long userId, String status);
    List<FamilyMember> findAllByFamilyIdAndStatusOrderByJoinedAtAsc(Long familyId, String status);
    Optional<FamilyMember> findByFamilyIdAndUserId(Long familyId, Long userId);
    Optional<FamilyMember> findByFamilyIdAndUserIdAndStatus(Long familyId, Long userId, String status);
    long countByFamilyIdAndStatus(Long familyId, String status);
}
