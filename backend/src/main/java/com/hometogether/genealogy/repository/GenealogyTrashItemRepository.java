package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyTrashItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface GenealogyTrashItemRepository extends JpaRepository<GenealogyTrashItem, Long> {
    List<GenealogyTrashItem> findAllByGenealogyIdAndRestoredAtIsNullAndPermanentlyDeletedAtIsNullOrderByDeletedAtDesc(Long genealogyId);
    Optional<GenealogyTrashItem> findByIdAndGenealogyId(Long id, Long genealogyId);
    List<GenealogyTrashItem> findAllByRestoredAtIsNullAndPermanentlyDeletedAtIsNullAndExpiresAtBetween(Instant from, Instant to);
}
