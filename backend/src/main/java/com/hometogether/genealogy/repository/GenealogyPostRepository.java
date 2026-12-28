package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyPost;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyPostRepository extends JpaRepository<GenealogyPost, Long> {
    List<GenealogyPost> findAllByGenealogyIdAndDeletedAtIsNullOrderByPinnedDescCreatedAtDescIdDesc(Long genealogyId);
    Optional<GenealogyPost> findByIdAndGenealogyIdAndDeletedAtIsNull(Long id, Long genealogyId);
    long countByGenealogyIdAndCategoryIdAndDeletedAtIsNull(Long genealogyId, Long categoryId);
}
