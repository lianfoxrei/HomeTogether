package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyLibraryAlbum;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyLibraryAlbumRepository extends JpaRepository<GenealogyLibraryAlbum, Long> {
    List<GenealogyLibraryAlbum> findAllByGenealogyIdAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(Long genealogyId);
    Optional<GenealogyLibraryAlbum> findByIdAndGenealogyIdAndDeletedAtIsNull(Long id, Long genealogyId);
}
