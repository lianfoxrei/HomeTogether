package com.hometogether.user.repository;

import com.hometogether.user.entity.GenealogyFamilyMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyFamilyMemberRepository extends JpaRepository<GenealogyFamilyMember, Long> {
    List<GenealogyFamilyMember> findAllByUserIdAndStatus(Long userId, String status);
    List<GenealogyFamilyMember> findAllByGenealogyFamilyIdInAndUserIdAndStatus(List<Long> linkIds, Long userId, String status);
    List<GenealogyFamilyMember> findAllByGenealogyFamilyIdInAndStatusOrderByAssignedAtAscIdAsc(List<Long> linkIds, String status);
    Optional<GenealogyFamilyMember> findByGenealogyFamilyIdAndUserId(Long linkId, Long userId);
}
