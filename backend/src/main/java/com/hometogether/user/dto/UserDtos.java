package com.hometogether.user.dto;

import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class UserDtos {

    private UserDtos() {}

    public record UserProfileResponse(
        Long id,
        String email,
        String username,
        Instant usernameChangedAt,
        String fullName,
        String avatarUrl,
        String phone,
        boolean showPhone,
        boolean emailBudgetAlertsEnabled,
        boolean emailScheduleRemindersEnabled,
        boolean emailTaskRemindersEnabled,
        boolean showBirthdayToFamily,
        boolean hideBirthYear,
        LocalDate dateOfBirth,
        String gender,
        boolean emailVerified,
        boolean hasPassword,
        List<String> linkedProviders,
        boolean systemAdmin,
        String systemRole
    ) {}

    public record UpdateProfileRequest(
        @Size(min = 2, max = 150) String fullName,
        @Size(min = 3, max = 30) String username,
        @Size(max = 20) String phone,
        Boolean showPhone,
        Boolean emailBudgetAlertsEnabled,
        Boolean emailScheduleRemindersEnabled,
        Boolean emailTaskRemindersEnabled,
        Boolean showBirthdayToFamily,
        Boolean hideBirthYear,
        @Past LocalDate dateOfBirth,
        @Size(max = 20) String gender,
        @Size(max = 500) String avatarUrl
    ) {}

    public record UserLookupResponse(
        Long id,
        String username,
        String fullName,
        String avatarUrl
    ) {}

    public record DashboardSummaryResponse(
        long familyCount,
        long activeSessionCount,
        long unreadNotificationCount,
        List<String> linkedProviders
    ) {}
}
