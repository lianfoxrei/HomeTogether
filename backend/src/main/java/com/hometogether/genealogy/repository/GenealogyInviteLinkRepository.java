package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyInviteLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyInviteLinkRepository extends JpaRepository<GenealogyInviteLink, Long> {
    Optional<GenealogyInviteLink> findByTokenHashAndRevokedAtIsNull(String tokenHash);
    Optional<GenealogyInviteLink> findByCodeIgnoreCaseAndRevokedAtIsNull(String code);
    List<GenealogyInviteLink> findAllByGenealogyIdAndRevokedAtIsNullOrderByCreatedAtDescIdDesc(Long genealogyId);
    Optional<GenealogyInviteLink> findByIdAndGenealogyId(Long id, Long genealogyId);
}
