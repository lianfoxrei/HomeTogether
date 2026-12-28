package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyOwnerHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GenealogyOwnerHistoryRepository extends JpaRepository<GenealogyOwnerHistory, Long> {
    List<GenealogyOwnerHistory> findAllByGenealogyIdOrderByCreatedAtDesc(Long genealogyId);
}
