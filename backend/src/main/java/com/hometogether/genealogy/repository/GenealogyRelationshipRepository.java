package com.hometogether.genealogy.repository;

import com.hometogether.genealogy.entity.GenealogyRelationship;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GenealogyRelationshipRepository extends JpaRepository<GenealogyRelationship, Long> {
    List<GenealogyRelationship> findAllByGenealogyIdAndDeletedAtIsNull(Long genealogyId);
    boolean existsByGenealogyIdAndPersonIdAndRelatedPersonIdAndRelationshipTypeAndDeletedAtIsNull(
        Long genealogyId, Long personId, Long relatedPersonId, String relationshipType
    );
}
