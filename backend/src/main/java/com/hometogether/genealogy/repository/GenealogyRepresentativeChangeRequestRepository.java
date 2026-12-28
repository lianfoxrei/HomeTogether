package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyRepresentativeChangeRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyRepresentativeChangeRequestRepository
    extends JpaRepository<GenealogyRepresentativeChangeRequest, Long> {
    List<GenealogyRepresentativeChangeRequest> findAllByGenealogyFamilyIdOrderByCreatedAtDesc(Long genealogyFamilyId);
    Optional<GenealogyRepresentativeChangeRequest> findByIdAndStatus(Long id, String status);
}
