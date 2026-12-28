package com.hometogether.family.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "family_role_histories")
public class FamilyRoleHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "family_id", nullable = false)
    private Long familyId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "old_role", length = 20)
    private String oldRole;

    @Column(name = "new_role", nullable = false, length = 20)
    private String newRole;

    @Column(name = "changed_by", nullable = false)
    private Long changedBy;

    @Column(columnDefinition = "text")
    private String reason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setFamilyId(Long familyId) { this.familyId = familyId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public void setOldRole(String oldRole) { this.oldRole = oldRole; }
    public void setNewRole(String newRole) { this.newRole = newRole; }
    public void setChangedBy(Long changedBy) { this.changedBy = changedBy; }
    public void setReason(String reason) { this.reason = reason; }
}
