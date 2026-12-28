package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyPersonMergeHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GenealogyPersonMergeHistoryRepository extends JpaRepository<GenealogyPersonMergeHistory, Long> {
    List<GenealogyPersonMergeHistory> findAllByGenealogyIdOrderByCreatedAtDesc(Long genealogyId);
}
