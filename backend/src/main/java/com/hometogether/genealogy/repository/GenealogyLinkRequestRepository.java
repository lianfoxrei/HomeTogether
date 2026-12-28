package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyLinkRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyLinkRequestRepository extends JpaRepository<GenealogyLinkRequest, Long> {
    List<GenealogyLinkRequest> findAllByGenealogyIdAndStatusOrderByCreatedAtDesc(Long genealogyId, String status);
    Optional<GenealogyLinkRequest> findByIdAndGenealogyId(Long id, Long genealogyId);
}
