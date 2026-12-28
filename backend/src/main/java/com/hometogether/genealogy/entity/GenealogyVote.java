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
@Table(name = "genealogy_votes")
public class GenealogyVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "genealogy_id", nullable = false)
    private Long genealogyId;

    @Column(name = "vote_type", nullable = false, length = 30)
    private String voteType;

    @Column(name = "target_branch_id")
    private Long targetBranchId;

    @Column(name = "opened_by", nullable = false)
    private Long openedBy;

    @Column(name = "duration_days", nullable = false)
    private Integer durationDays;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(nullable = false, length = 20)
    private String status = "OPEN";

    @Column(name = "closed_early", nullable = false)
    private boolean closedEarly;

    @Column(name = "close_reason", length = 50)
    private String closeReason;

    @Column(name = "auto_finalized", nullable = false)
    private boolean autoFinalized = true;

    @Column(name = "total_families_snapshot", nullable = false)
    private Integer totalFamiliesSnapshot;

    @Column(name = "required_participation", nullable = false)
    private Integer requiredParticipation;

    @Column(name = "yes_count", nullable = false)
    private Integer yesCount = 0;

    @Column(name = "no_count", nullable = false)
    private Integer noCount = 0;

    @Column(name = "result_at")
    private Instant resultAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
        if (status == null) status = "OPEN";
        if (yesCount == null) yesCount = 0;
        if (noCount == null) noCount = 0;
    }

    public Long getId() { return id; }
    public Long getGenealogyId() { return genealogyId; }
    public void setGenealogyId(Long genealogyId) { this.genealogyId = genealogyId; }
    public String getVoteType() { return voteType; }
    public void setVoteType(String voteType) { this.voteType = voteType; }
    public Long getTargetBranchId() { return targetBranchId; }
    public void setTargetBranchId(Long targetBranchId) { this.targetBranchId = targetBranchId; }
    public Long getOpenedBy() { return openedBy; }
    public void setOpenedBy(Long openedBy) { this.openedBy = openedBy; }
    public Integer getDurationDays() { return durationDays; }
    public void setDurationDays(Integer durationDays) { this.durationDays = durationDays; }
    public Instant getStartsAt() { return startsAt; }
    public void setStartsAt(Instant startsAt) { this.startsAt = startsAt; }
    public Instant getEndsAt() { return endsAt; }
    public void setEndsAt(Instant endsAt) { this.endsAt = endsAt; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isClosedEarly() { return closedEarly; }
    public void setClosedEarly(boolean closedEarly) { this.closedEarly = closedEarly; }
    public String getCloseReason() { return closeReason; }
    public void setCloseReason(String closeReason) { this.closeReason = closeReason; }
    public boolean isAutoFinalized() { return autoFinalized; }
    public void setAutoFinalized(boolean autoFinalized) { this.autoFinalized = autoFinalized; }
    public Integer getTotalFamiliesSnapshot() { return totalFamiliesSnapshot; }
    public void setTotalFamiliesSnapshot(Integer totalFamiliesSnapshot) { this.totalFamiliesSnapshot = totalFamiliesSnapshot; }
    public Integer getRequiredParticipation() { return requiredParticipation; }
    public void setRequiredParticipation(Integer requiredParticipation) { this.requiredParticipation = requiredParticipation; }
    public Integer getYesCount() { return yesCount; }
    public void setYesCount(Integer yesCount) { this.yesCount = yesCount; }
    public Integer getNoCount() { return noCount; }
    public void setNoCount(Integer noCount) { this.noCount = noCount; }
    public Instant getResultAt() { return resultAt; }
    public void setResultAt(Instant resultAt) { this.resultAt = resultAt; }
    public Instant getCreatedAt() { return createdAt; }
}
