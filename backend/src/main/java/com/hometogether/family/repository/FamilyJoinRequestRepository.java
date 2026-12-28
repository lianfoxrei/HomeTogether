package com.hometogether.family.repository;

import com.hometogether.family.entity.FamilyJoinRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FamilyJoinRequestRepository extends JpaRepository<FamilyJoinRequest, Long> {
    List<FamilyJoinRequest> findAllByFamilyIdAndStatusOrderByCreatedAtDesc(Long familyId, String status);
    Optional<FamilyJoinRequest> findByIdAndFamilyId(Long id, Long familyId);
    boolean existsByFamilyIdAndUserIdAndStatus(Long familyId, Long userId, String status);
}
