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
@Table(name = "genealogy_vote_ballots")
public class GenealogyVoteBallot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "vote_id", nullable = false)
    private Long voteId;

    @Column(name = "family_id", nullable = false)
    private Long familyId;

    @Column(name = "representative_user_id", nullable = false)
    private Long representativeUserId;

    @Column(nullable = false, length = 10)
    private String choice;

    @Column(columnDefinition = "text")
    private String reason;

    @Column(name = "voted_at", nullable = false)
    private Instant votedAt;

    @PrePersist
    void onCreate() {
        if (votedAt == null) votedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getVoteId() { return voteId; }
    public void setVoteId(Long voteId) { this.voteId = voteId; }
    public Long getFamilyId() { return familyId; }
    public void setFamilyId(Long familyId) { this.familyId = familyId; }
    public Long getRepresentativeUserId() { return representativeUserId; }
    public void setRepresentativeUserId(Long representativeUserId) { this.representativeUserId = representativeUserId; }
    public String getChoice() { return choice; }
    public void setChoice(String choice) { this.choice = choice; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Instant getVotedAt() { return votedAt; }
    public void setVotedAt(Instant votedAt) { this.votedAt = votedAt; }
}
