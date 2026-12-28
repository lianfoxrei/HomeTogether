package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GenealogyInvitationRepository extends JpaRepository<GenealogyInvitation, Long> {
    List<GenealogyInvitation> findAllByFamilyIdInAndStatusOrderByCreatedAtDesc(List<Long> familyIds, String status);
    List<GenealogyInvitation> findAllByGenealogyIdAndStatusOrderByCreatedAtDesc(Long genealogyId, String status);
    boolean existsByGenealogyIdAndFamilyIdAndStatus(Long genealogyId, Long familyId, String status);
}
