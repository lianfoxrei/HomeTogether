package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyCategoryRepository extends JpaRepository<GenealogyCategory, Long> {
    List<GenealogyCategory> findAllByGenealogyIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(Long genealogyId);
    Optional<GenealogyCategory> findByIdAndGenealogyIdAndDeletedAtIsNull(Long id, Long genealogyId);
}
