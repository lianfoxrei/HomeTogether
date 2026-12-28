package com.hometogether.genealogy.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "genealogy_relationships")
public class GenealogyRelationship {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "genealogy_id", nullable = false)
    private Long genealogyId;

    @Column(name = "person_id", nullable = false)
    private Long personId;

    @Column(name = "related_person_id", nullable = false)
    private Long relatedPersonId;

    @Column(name = "relationship_type", nullable = false, length = 20)
    private String relationshipType;

    @Column(name = "parent_type", length = 20)
    private String parentType;

    @Column(name = "created_by", nullable = false)
    private Long createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getGenealogyId() { return genealogyId; }
    public void setGenealogyId(Long genealogyId) { this.genealogyId = genealogyId; }
    public Long getPersonId() { return personId; }
    public void setPersonId(Long personId) { this.personId = personId; }
    public Long getRelatedPersonId() { return relatedPersonId; }
    public void setRelatedPersonId(Long relatedPersonId) { this.relatedPersonId = relatedPersonId; }
    public String getRelationshipType() { return relationshipType; }
    public void setRelationshipType(String relationshipType) { this.relationshipType = relationshipType; }
    public String getParentType() { return parentType; }
    public void setParentType(String parentType) { this.parentType = parentType; }
    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
