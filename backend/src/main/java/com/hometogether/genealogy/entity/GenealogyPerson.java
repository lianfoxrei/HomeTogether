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
import java.time.LocalDate;

@Entity
@Table(name = "genealogy_persons")
public class GenealogyPerson {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "genealogy_id", nullable = false)
    private Long genealogyId;

    @Column(name = "full_name", nullable = false, length = 200)
    private String fullName;

    @Column(name = "alternate_name", length = 200)
    private String alternateName;

    @Column(length = 20)
    private String gender;

    @Column(name = "birth_order")
    private Integer birthOrder;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(name = "lunar_birth_date", length = 50)
    private String lunarBirthDate;

    @Column(name = "death_date")
    private LocalDate deathDate;

    @Column(name = "lunar_death_date", length = 50)
    private String lunarDeathDate;

    @Column(name = "birth_place", length = 255)
    private String birthPlace;

    @Column(name = "death_place", length = 255)
    private String deathPlace;

    @Column(name = "burial_place", length = 255)
    private String burialPlace;

    @Column(length = 200)
    private String occupation;

    @Column(length = 30)
    private String phone;

    @Column(length = 255)
    private String address;

    @Column(columnDefinition = "longtext")
    private String biography;

    @Column(name = "avatar_media_id")
    private Long avatarMediaId;

    @Column(name = "avatar_external_url", length = 1000)
    private String avatarExternalUrl;

    @Column(name = "is_living", nullable = false)
    private boolean living = true;

    @Column(name = "created_by", nullable = false)
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "merged_into_person_id")
    private Long mergedIntoPersonId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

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
    public Long getGenealogyId() { return genealogyId; }
    public void setGenealogyId(Long genealogyId) { this.genealogyId = genealogyId; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getAlternateName() { return alternateName; }
    public void setAlternateName(String alternateName) { this.alternateName = alternateName; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public Integer getBirthOrder() { return birthOrder; }
    public void setBirthOrder(Integer birthOrder) { this.birthOrder = birthOrder; }
    public LocalDate getBirthDate() { return birthDate; }
    public void setBirthDate(LocalDate birthDate) { this.birthDate = birthDate; }
    public String getLunarBirthDate() { return lunarBirthDate; }
    public void setLunarBirthDate(String lunarBirthDate) { this.lunarBirthDate = lunarBirthDate; }
    public LocalDate getDeathDate() { return deathDate; }
    public void setDeathDate(LocalDate deathDate) { this.deathDate = deathDate; }
    public String getLunarDeathDate() { return lunarDeathDate; }
    public void setLunarDeathDate(String lunarDeathDate) { this.lunarDeathDate = lunarDeathDate; }
    public String getBirthPlace() { return birthPlace; }
    public void setBirthPlace(String birthPlace) { this.birthPlace = birthPlace; }
    public String getDeathPlace() { return deathPlace; }
    public void setDeathPlace(String deathPlace) { this.deathPlace = deathPlace; }
    public String getBurialPlace() { return burialPlace; }
    public void setBurialPlace(String burialPlace) { this.burialPlace = burialPlace; }
    public String getOccupation() { return occupation; }
    public void setOccupation(String occupation) { this.occupation = occupation; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getBiography() { return biography; }
    public void setBiography(String biography) { this.biography = biography; }
    public Long getAvatarMediaId() { return avatarMediaId; }
    public void setAvatarMediaId(Long avatarMediaId) { this.avatarMediaId = avatarMediaId; }
    public String getAvatarExternalUrl() { return avatarExternalUrl; }
    public void setAvatarExternalUrl(String avatarExternalUrl) { this.avatarExternalUrl = avatarExternalUrl; }
    public boolean isLiving() { return living; }
    public void setLiving(boolean living) { this.living = living; }
    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }
    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }
    public Long getMergedIntoPersonId() { return mergedIntoPersonId; }
    public void setMergedIntoPersonId(Long mergedIntoPersonId) { this.mergedIntoPersonId = mergedIntoPersonId; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
