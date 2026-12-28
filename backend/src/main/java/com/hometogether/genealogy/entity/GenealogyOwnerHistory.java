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
@Table(name = "genealogy_owner_histories")
public class GenealogyOwnerHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "genealogy_id", nullable = false)
    private Long genealogyId;

    @Column(name = "old_owner_id")
    private Long oldOwnerId;

    @Column(name = "new_owner_id", nullable = false)
    private Long newOwnerId;

    @Column(name = "transfer_type", nullable = false, length = 30)
    private String transferType;

    @Column(name = "approved_by")
    private Long approvedBy;

    @Column(columnDefinition = "text")
    private String reason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getGenealogyId() { return genealogyId; }
    public void setGenealogyId(Long genealogyId) { this.genealogyId = genealogyId; }
    public Long getOldOwnerId() { return oldOwnerId; }
    public void setOldOwnerId(Long oldOwnerId) { this.oldOwnerId = oldOwnerId; }
    public Long getNewOwnerId() { return newOwnerId; }
    public void setNewOwnerId(Long newOwnerId) { this.newOwnerId = newOwnerId; }
    public String getTransferType() { return transferType; }
    public void setTransferType(String transferType) { this.transferType = transferType; }
    public Long getApprovedBy() { return approvedBy; }
    public void setApprovedBy(Long approvedBy) { this.approvedBy = approvedBy; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Instant getCreatedAt() { return createdAt; }
}
