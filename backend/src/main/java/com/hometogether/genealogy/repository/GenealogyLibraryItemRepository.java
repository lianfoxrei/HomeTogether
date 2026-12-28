package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyLibraryItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyLibraryItemRepository extends JpaRepository<GenealogyLibraryItem, Long> {
    List<GenealogyLibraryItem> findAllByGenealogyIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(Long genealogyId);
    List<GenealogyLibraryItem> findAllByGenealogyIdAndAlbumIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(Long genealogyId, Long albumId);
    Optional<GenealogyLibraryItem> findByIdAndGenealogyIdAndDeletedAtIsNull(Long id, Long genealogyId);
    long countByAlbumIdAndDeletedAtIsNull(Long albumId);
}
