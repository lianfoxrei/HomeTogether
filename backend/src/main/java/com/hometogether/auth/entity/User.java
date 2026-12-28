package com.hometogether.auth.entity;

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
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(unique = true, length = 30)
    private String username;

    @Column(name = "username_changed_at")
    private Instant usernameChangedAt;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(length = 20)
    private String phone;

    @Column(name = "show_phone", nullable = false)
    private boolean showPhone = true;

    @Column(name = "email_budget_alerts_enabled", nullable = false)
    private boolean emailBudgetAlertsEnabled = true;

    @Column(name = "email_schedule_reminders_enabled", nullable = false)
    private boolean emailScheduleRemindersEnabled = true;

    @Column(name = "email_task_reminders_enabled", nullable = false)
    private boolean emailTaskRemindersEnabled = true;

    @Column(name = "show_birthday_to_family", nullable = false)
    private boolean showBirthdayToFamily = true;

    @Column(name = "hide_birth_year", nullable = false)
    private boolean hideBirthYear = false;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(length = 20)
    private String gender;

    @Column(nullable = false, length = 30)
    private String status = "ACTIVE";

    @Column(name = "is_system_admin", nullable = false)
    private boolean systemAdmin = false;

    @Column(name = "system_role", nullable = false, length = 20)
    private String systemRole = "USER";

    @Column(name = "failed_login_attempts", nullable = false)
    private Integer failedLoginAttempts = 0;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "email_verified_at")
    private Instant emailVerifiedAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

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
        if (status == null) status = "ACTIVE";
        if (failedLoginAttempts == null) failedLoginAttempts = 0;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public Instant getUsernameChangedAt() { return usernameChangedAt; }
    public void setUsernameChangedAt(Instant usernameChangedAt) { this.usernameChangedAt = usernameChangedAt; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public boolean isShowPhone() { return showPhone; }
    public void setShowPhone(boolean showPhone) { this.showPhone = showPhone; }
    public boolean isEmailBudgetAlertsEnabled() { return emailBudgetAlertsEnabled; }
    public void setEmailBudgetAlertsEnabled(boolean emailBudgetAlertsEnabled) { this.emailBudgetAlertsEnabled = emailBudgetAlertsEnabled; }
    public boolean isEmailScheduleRemindersEnabled() { return emailScheduleRemindersEnabled; }
    public void setEmailScheduleRemindersEnabled(boolean emailScheduleRemindersEnabled) { this.emailScheduleRemindersEnabled = emailScheduleRemindersEnabled; }
    public boolean isEmailTaskRemindersEnabled() { return emailTaskRemindersEnabled; }
    public void setEmailTaskRemindersEnabled(boolean emailTaskRemindersEnabled) { this.emailTaskRemindersEnabled = emailTaskRemindersEnabled; }
    public boolean isShowBirthdayToFamily() { return showBirthdayToFamily; }
    public void setShowBirthdayToFamily(boolean showBirthdayToFamily) { this.showBirthdayToFamily = showBirthdayToFamily; }
    public boolean isHideBirthYear() { return hideBirthYear; }
    public void setHideBirthYear(boolean hideBirthYear) { this.hideBirthYear = hideBirthYear; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isSystemAdmin() { return systemAdmin || "SUPER_ADMIN".equals(systemRole) || "SUB_ADMIN".equals(systemRole); }
    public void setSystemAdmin(boolean systemAdmin) { this.systemAdmin = systemAdmin; }
    public String getSystemRole() { return systemRole == null ? "USER" : systemRole; }
    public void setSystemRole(String systemRole) {
        this.systemRole = (systemRole == null || systemRole.isBlank()) ? "USER" : systemRole;
        this.systemAdmin = "SUPER_ADMIN".equals(this.systemRole) || "SUB_ADMIN".equals(this.systemRole);
    }
    public Integer getFailedLoginAttempts() { return failedLoginAttempts; }
    public void setFailedLoginAttempts(Integer failedLoginAttempts) { this.failedLoginAttempts = failedLoginAttempts; }
    public Instant getLockedUntil() { return lockedUntil; }
    public void setLockedUntil(Instant lockedUntil) { this.lockedUntil = lockedUntil; }
    public Instant getEmailVerifiedAt() { return emailVerifiedAt; }
    public void setEmailVerifiedAt(Instant emailVerifiedAt) { this.emailVerifiedAt = emailVerifiedAt; }
    public Instant getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
}
