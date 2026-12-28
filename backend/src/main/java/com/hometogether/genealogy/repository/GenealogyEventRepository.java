package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GenealogyEventRepository extends JpaRepository<GenealogyEvent, Long> {
    List<GenealogyEvent> findAllByGenealogyIdAndDeletedAtIsNullOrderByEventDateDescCreatedAtDesc(Long genealogyId);
    Optional<GenealogyEvent> findByIdAndGenealogyIdAndDeletedAtIsNull(Long id, Long genealogyId);
}
