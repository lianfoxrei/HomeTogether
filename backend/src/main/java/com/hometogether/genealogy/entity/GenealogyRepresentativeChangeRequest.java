package com.hometogether.genealogy.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "genealogy_representative_change_requests")
public class GenealogyRepresentativeChangeRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "genealogy_family_id", nullable = false)
    private Long genealogyFamilyId;

    @Column(name = "current_representative_id", nullable = false)
    private Long currentRepresentativeId;

    @Column(name = "proposed_representative_id", nullable = false)
    private Long proposedRepresentativeId;

    @Column(name = "requested_by", nullable = false)
    private Long requestedBy;

    @Column(name = "current_rep_consented_at")
    private Instant currentRepConsentedAt;

    @Column(name = "proposed_rep_consented_at")
    private Instant proposedRepConsentedAt;

    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(columnDefinition = "text")
    private String reason;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getGenealogyFamilyId() { return genealogyFamilyId; }
    public void setGenealogyFamilyId(Long genealogyFamilyId) { this.genealogyFamilyId = genealogyFamilyId; }
    public Long getCurrentRepresentativeId() { return currentRepresentativeId; }
    public void setCurrentRepresentativeId(Long currentRepresentativeId) { this.currentRepresentativeId = currentRepresentativeId; }
    public Long getProposedRepresentativeId() { return proposedRepresentativeId; }
    public void setProposedRepresentativeId(Long proposedRepresentativeId) { this.proposedRepresentativeId = proposedRepresentativeId; }
    public Long getRequestedBy() { return requestedBy; }
    public void setRequestedBy(Long requestedBy) { this.requestedBy = requestedBy; }
    public Instant getCurrentRepConsentedAt() { return currentRepConsentedAt; }
    public void setCurrentRepConsentedAt(Instant currentRepConsentedAt) { this.currentRepConsentedAt = currentRepConsentedAt; }
    public Instant getProposedRepConsentedAt() { return proposedRepConsentedAt; }
    public void setProposedRepConsentedAt(Instant proposedRepConsentedAt) { this.proposedRepConsentedAt = proposedRepConsentedAt; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Instant getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(Instant resolvedAt) { this.resolvedAt = resolvedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
