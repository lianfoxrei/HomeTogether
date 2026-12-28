package com.hometogether.user.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.auth.entity.AuthIdentity;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.AuthIdentityRepository;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.user.dto.UserDtos.*;
import com.hometogether.user.entity.GenealogyFamilyMember;
import com.hometogether.user.repository.DashboardStatsRepository;
import com.hometogether.user.repository.GenealogyFamilyMemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;

@Service
public class UserProfileService {

    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[a-z0-9._]{3,30}$");
    private static final long USERNAME_CHANGE_COOLDOWN_DAYS = 30;

    private final UserRepository userRepository;
    private final AuthIdentityRepository authIdentityRepository;
    private final UserSessionRepository userSessionRepository;
    private final GenealogyFamilyMemberRepository genealogyFamilyMemberRepository;
    private final DashboardStatsRepository dashboardStatsRepository;
    private final AuditService auditService;
    private final Clock clock;

    public UserProfileService(
        UserRepository userRepository,
        AuthIdentityRepository authIdentityRepository,
        UserSessionRepository userSessionRepository,
        GenealogyFamilyMemberRepository genealogyFamilyMemberRepository,
        DashboardStatsRepository dashboardStatsRepository,
        AuditService auditService,
        Clock clock
    ) {
        this.userRepository = userRepository;
        this.authIdentityRepository = authIdentityRepository;
        this.userSessionRepository = userSessionRepository;
        this.genealogyFamilyMemberRepository = genealogyFamilyMemberRepository;
        this.dashboardStatsRepository = dashboardStatsRepository;
        this.auditService = auditService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(CurrentUser currentUser) {
        User user = userRepository.findById(currentUser.userId())
            .filter(u -> u.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
        return toResponse(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(CurrentUser currentUser, UpdateProfileRequest req) {
        User user = userRepository.findById(currentUser.userId())
            .filter(u -> u.getDeletedAt() == null)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));

        LocalDate previousDob = user.getDateOfBirth();

        if (req.fullName() != null && !req.fullName().isBlank()) {
            user.setFullName(req.fullName().trim());
        }
        if (req.username() != null && !req.username().isBlank()) {
            String normalized = normalizeUsername(req.username());
            if (!USERNAME_PATTERN.matcher(normalized).matches()) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Username must be 3-30 characters using only lowercase letters, numbers, dots, or underscores."
                );
            }
            if (!Objects.equals(normalized, user.getUsername())) {
                Instant now = Instant.now(clock);
                if (user.getUsername() != null
                    && user.getUsernameChangedAt() != null
                    && user.getUsernameChangedAt().plus(USERNAME_CHANGE_COOLDOWN_DAYS, ChronoUnit.DAYS).isAfter(now)) {
                    throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "You can only change your username once every 30 days."
                    );
                }
                if (userRepository.existsByUsernameIgnoreCase(normalized)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already taken.");
                }
                user.setUsername(normalized);
                user.setUsernameChangedAt(now);
            }
        }
        if (req.phone() != null) {
            String trimmed = req.phone().trim();
            user.setPhone(trimmed.isEmpty() ? null : trimmed);
        }
        if (req.showPhone() != null) {
            user.setShowPhone(req.showPhone());
        }
        if (req.emailBudgetAlertsEnabled() != null) {
            user.setEmailBudgetAlertsEnabled(req.emailBudgetAlertsEnabled());
        }
        if (req.emailScheduleRemindersEnabled() != null) {
            user.setEmailScheduleRemindersEnabled(req.emailScheduleRemindersEnabled());
        }
        if (req.emailTaskRemindersEnabled() != null) {
            user.setEmailTaskRemindersEnabled(req.emailTaskRemindersEnabled());
        }
        if (req.showBirthdayToFamily() != null) {
            user.setShowBirthdayToFamily(req.showBirthdayToFamily());
        }
        if (req.hideBirthYear() != null) {
            user.setHideBirthYear(req.hideBirthYear());
        }
        if (req.gender() != null) {
            String trimmed = req.gender().trim().toUpperCase();
            user.setGender(trimmed.isEmpty() ? null : trimmed);
        }
        if (req.avatarUrl() != null) {
            String trimmed = req.avatarUrl().trim();
            user.setAvatarUrl(trimmed.isEmpty() ? null : trimmed);
        }
        if (req.dateOfBirth() != null) {
            user.setDateOfBirth(req.dateOfBirth());
        }

        user = userRepository.save(user);

        if (req.dateOfBirth() != null && !Objects.equals(previousDob, req.dateOfBirth())) {
            reEvaluateGenealogyAgeRoles(user.getId(), req.dateOfBirth());
        }

        auditService.logUserEvent(user.getId(), "USER_PROFILE_UPDATED", "USER", user.getId(), "SUCCESS", null);
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary(CurrentUser currentUser) {
        long familyCount = dashboardStatsRepository.countActiveFamiliesByUserId(currentUser.userId());
        long activeSessionCount = userSessionRepository
            .countByUserIdAndRevokedAtIsNullAndExpiresAtAfter(currentUser.userId(), Instant.now(clock));
        long unreadNotificationCount = dashboardStatsRepository.countUnreadNotificationsByUserId(currentUser.userId());
        List<String> linkedProviders = authIdentityRepository.findAllByUserId(currentUser.userId())
            .stream()
            .map(AuthIdentity::getProvider)
            .distinct()
            .toList();
        return new DashboardSummaryResponse(familyCount, activeSessionCount, unreadNotificationCount, linkedProviders);
    }

    private void reEvaluateGenealogyAgeRoles(Long userId, LocalDate dateOfBirth) {
        LocalDate todayUtc = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        int age = Period.between(dateOfBirth, todayUtc).getYears();
        List<GenealogyFamilyMember> memberships =
            genealogyFamilyMemberRepository.findAllByUserIdAndStatus(userId, "ACTIVE");
        if (memberships.isEmpty()) {
            return;
        }
        boolean changed = false;
        Instant now = Instant.now(clock);
        for (GenealogyFamilyMember member : memberships) {
            if ("ADMIN".equals(member.getRole())) {
                continue; // Representative ADMIN role is governed by Family-Genealogy link policy
            }
            if (age >= 18 && "VIEWER".equals(member.getRole())) {
                member.setRole("EDITOR");
                member.setAssignedAt(now);
                changed = true;
            } else if (age < 18 && "EDITOR".equals(member.getRole())) {
                member.setRole("VIEWER");
                member.setAssignedAt(now);
                changed = true;
            }
        }
        if (changed) {
            genealogyFamilyMemberRepository.saveAll(memberships);
            auditService.logUserEvent(userId, "GENEALOGY_AGE_ROLE_REEVALUATED", "USER", userId, "SUCCESS", "age=" + age);
        }
    }

    @Transactional(readOnly = true)
    public UserLookupResponse lookupByExactUsername(String rawUsername) {
        if (rawUsername == null || rawUsername.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username is required.");
        }
        String normalized = normalizeUsername(rawUsername);
        User user = userRepository.findByUsernameIgnoreCaseAndDeletedAtIsNull(normalized)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No user found with that username."));
        return new UserLookupResponse(user.getId(), user.getUsername(), user.getFullName(), MediaStorageService.refreshIfSignedMediaUrl(user.getAvatarUrl()));
    }

    private String normalizeUsername(String raw) {
        String s = raw.trim().toLowerCase();
        if (s.startsWith("@")) s = s.substring(1).trim();
        return s;
    }

    private UserProfileResponse toResponse(User user) {
        List<String> providers = authIdentityRepository.findAllByUserId(user.getId())
            .stream()
            .map(AuthIdentity::getProvider)
            .distinct()
            .toList();
        return new UserProfileResponse(
            user.getId(),
            user.getEmail(),
            user.getUsername(),
            user.getUsernameChangedAt(),
            user.getFullName(),
            MediaStorageService.refreshIfSignedMediaUrl(user.getAvatarUrl()),
            user.getPhone(),
            user.isShowPhone(),
            user.isEmailBudgetAlertsEnabled(),
            user.isEmailScheduleRemindersEnabled(),
            user.isEmailTaskRemindersEnabled(),
            user.isShowBirthdayToFamily(),
            user.isHideBirthYear(),
            user.getDateOfBirth(),
            user.getGender(),
            user.getEmailVerifiedAt() != null,
            user.getPasswordHash() != null,
            providers,
            user.isSystemAdmin(),
            user.getSystemRole()
        );
    }
}
