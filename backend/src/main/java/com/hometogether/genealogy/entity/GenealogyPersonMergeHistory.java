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
@Table(name = "genealogy_person_merge_histories")
public class GenealogyPersonMergeHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "genealogy_id", nullable = false)
    private Long genealogyId;

    @Column(name = "source_person_id", nullable = false)
    private Long sourcePersonId;

    @Column(name = "target_person_id", nullable = false)
    private Long targetPersonId;

    @Column(name = "merged_by", nullable = false)
    private Long mergedBy;

    @Column(name = "merge_snapshot", nullable = false, columnDefinition = "json")
    private String mergeSnapshot;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getGenealogyId() { return genealogyId; }
    public void setGenealogyId(Long genealogyId) { this.genealogyId = genealogyId; }
    public Long getSourcePersonId() { return sourcePersonId; }
    public void setSourcePersonId(Long sourcePersonId) { this.sourcePersonId = sourcePersonId; }
    public Long getTargetPersonId() { return targetPersonId; }
    public void setTargetPersonId(Long targetPersonId) { this.targetPersonId = targetPersonId; }
    public Long getMergedBy() { return mergedBy; }
    public void setMergedBy(Long mergedBy) { this.mergedBy = mergedBy; }
    public String getMergeSnapshot() { return mergeSnapshot; }
    public void setMergeSnapshot(String mergeSnapshot) { this.mergeSnapshot = mergeSnapshot; }
    public Instant getCreatedAt() { return createdAt; }
}
