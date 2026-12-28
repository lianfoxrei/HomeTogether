package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyFamily;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyFamilyRepository extends JpaRepository<GenealogyFamily, Long> {
    List<GenealogyFamily> findAllByGenealogyIdAndStatus(Long genealogyId, String status);
    List<GenealogyFamily> findAllByFamilyIdAndStatus(Long familyId, String status);
    List<GenealogyFamily> findAllByFamilyIdInAndStatus(List<Long> familyIds, String status);
    Optional<GenealogyFamily> findByGenealogyIdAndFamilyId(Long genealogyId, Long familyId);
    Optional<GenealogyFamily> findByGenealogyIdAndFamilyIdAndStatus(Long genealogyId, Long familyId, String status);
}
