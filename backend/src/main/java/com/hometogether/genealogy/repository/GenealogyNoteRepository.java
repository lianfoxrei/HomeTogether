package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyNote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GenealogyNoteRepository extends JpaRepository<GenealogyNote, Long> {
    List<GenealogyNote> findAllByGenealogyIdAndPersonIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long genealogyId, Long personId);
}
