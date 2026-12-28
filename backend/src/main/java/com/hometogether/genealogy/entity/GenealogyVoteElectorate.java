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
@Table(name = "genealogy_vote_electorates")
public class GenealogyVoteElectorate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "vote_id", nullable = false)
    private Long voteId;

    @Column(name = "genealogy_family_id", nullable = false)
    private Long genealogyFamilyId;

    @Column(name = "family_id", nullable = false)
    private Long familyId;

    @Column(name = "representative_user_id", nullable = false)
    private Long representativeUserId;

    @Column(name = "link_status", nullable = false, length = 20)
    private String linkStatus = "ACTIVE";

    @Column(name = "disconnected_at")
    private Instant disconnectedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
        if (linkStatus == null) linkStatus = "ACTIVE";
    }

    public Long getId() { return id; }
    public Long getVoteId() { return voteId; }
    public void setVoteId(Long voteId) { this.voteId = voteId; }
    public Long getGenealogyFamilyId() { return genealogyFamilyId; }
    public void setGenealogyFamilyId(Long genealogyFamilyId) { this.genealogyFamilyId = genealogyFamilyId; }
    public Long getFamilyId() { return familyId; }
    public void setFamilyId(Long familyId) { this.familyId = familyId; }
    public Long getRepresentativeUserId() { return representativeUserId; }
    public void setRepresentativeUserId(Long representativeUserId) { this.representativeUserId = representativeUserId; }
    public String getLinkStatus() { return linkStatus; }
    public void setLinkStatus(String linkStatus) { this.linkStatus = linkStatus; }
    public Instant getDisconnectedAt() { return disconnectedAt; }
    public void setDisconnectedAt(Instant disconnectedAt) { this.disconnectedAt = disconnectedAt; }
}
