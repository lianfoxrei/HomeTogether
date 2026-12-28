package com.hometogether.auth.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.memory.service.MediaStorageService;
import com.hometogether.auth.dto.AuthDtos.*;
import com.hometogether.auth.entity.AuthIdentity;
import com.hometogether.auth.entity.EmailVerificationToken;
import com.hometogether.auth.entity.LoginHistory;
import com.hometogether.auth.entity.PasswordResetToken;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.entity.UserSession;
import com.hometogether.auth.repository.AuthIdentityRepository;
import com.hometogether.auth.repository.EmailVerificationTokenRepository;
import com.hometogether.auth.repository.LoginHistoryRepository;
import com.hometogether.auth.repository.PasswordResetTokenRepository;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.repository.UserSessionRepository;
import com.hometogether.notification.service.NotificationEmailService;
import com.hometogether.notification.service.NotificationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final int OTP_EXPIRY_MINUTES = 15;
    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final UserRepository userRepository;
    private final AuthIdentityRepository authIdentityRepository;
    private final UserSessionRepository userSessionRepository;
    private final LoginHistoryRepository loginHistoryRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final GoogleIdTokenVerifierService googleVerifier;
    private final EmailOtpService emailOtpService;
    private final AuditService auditService;

    @Autowired(required = false)
    private NotificationService notificationService;

    @Autowired(required = false)
    private NotificationEmailService notificationEmailService;
    private final IpGeolocationService ipGeolocationService;

    public AuthService(
        UserRepository userRepository,
        AuthIdentityRepository authIdentityRepository,
        UserSessionRepository userSessionRepository,
        LoginHistoryRepository loginHistoryRepository,
        PasswordResetTokenRepository passwordResetTokenRepository,
        EmailVerificationTokenRepository emailVerificationTokenRepository,
        PasswordEncoder passwordEncoder,
        JwtTokenService jwtTokenService,
        GoogleIdTokenVerifierService googleVerifier,
        EmailOtpService emailOtpService,
        AuditService auditService,
        IpGeolocationService ipGeolocationService
    ) {
        this.userRepository = userRepository;
        this.authIdentityRepository = authIdentityRepository;
        this.userSessionRepository = userSessionRepository;
        this.loginHistoryRepository = loginHistoryRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
        this.googleVerifier = googleVerifier;
        this.emailOtpService = emailOtpService;
        this.auditService = auditService;
        this.ipGeolocationService = ipGeolocationService;
    }

    public AuthConfigResponse getPublicConfig() {
        return new AuthConfigResponse(
            googleVerifier.getGoogleClientId(),
            googleVerifier.isConfigured(),
            jwtTokenService.getAccessTokenTtlSeconds(),
            jwtTokenService.getDefaultRefreshTokenTtlSeconds(),
            jwtTokenService.getRememberMeRefreshTokenTtlSeconds()
        );
    }

    @Transactional
    public MessageResponse register(RegisterRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered.");
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setStatus("ACTIVE");
        user = userRepository.save(user);

        issueAndSendEmailVerificationOtp(user.getId(), user.getEmail());
        auditService.logUserEvent(user.getId(), "AUTH_REGISTER", "USER", user.getId(), "SUCCESS", null);
        return new MessageResponse("Account created. Please enter the 6-digit verification code sent to your email.");
    }

    @Transactional
    public MessageResponse verifyEmail(VerifyEmailRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired verification code."));

        if (user.getEmailVerifiedAt() != null) {
            return new MessageResponse("Email is already verified. You can sign in.");
        }

        EmailVerificationToken token = emailVerificationTokenRepository
            .findTopByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired verification code."));

        Instant now = Instant.now();
        if (token.getExpiresAt().isBefore(now) || token.getFailedAttempts() >= MAX_OTP_ATTEMPTS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification code has expired. Please request a new one.");
        }

        String expectedHash = jwtTokenService.sha256Hex(user.getId() + ":EMAIL_VERIFY:" + req.otp().trim());
        if (!expectedHash.equals(token.getTokenHash())) {
            token.setFailedAttempts(token.getFailedAttempts() + 1);
            emailVerificationTokenRepository.save(token);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired verification code.");
        }

        token.setUsedAt(now);
        emailVerificationTokenRepository.save(token);
        user.setEmailVerifiedAt(now);
        userRepository.save(user);
        auditService.logUserEvent(user.getId(), "AUTH_EMAIL_VERIFIED", "USER", user.getId(), "SUCCESS", null);

        return new MessageResponse("Email verified successfully. Please sign in.");
    }

    @Transactional
    public MessageResponse resendVerification(ResendVerificationRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail).ifPresent(user -> {
            if (user.getEmailVerifiedAt() != null) return;
            emailVerificationTokenRepository.findTopByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
                .ifPresent(existing -> {
                    if (existing.getCreatedAt() != null
                        && existing.getCreatedAt().plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(Instant.now())) {
                        throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait 60 seconds before requesting a new code.");
                    }
                    existing.setUsedAt(Instant.now());
                    emailVerificationTokenRepository.save(existing);
                });
            issueAndSendEmailVerificationOtp(user.getId(), user.getEmail());
        });

        return new MessageResponse("If the account needs verification, a new 6-digit code has been sent.");
    }

    @Transactional
    public AuthResponse login(LoginRequest req, HttpServletRequest httpReq) {
        String normalizedEmail = req.email().trim().toLowerCase();
        Optional<User> optUser = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail);
        RequestMeta meta = extractMeta(httpReq);

        if (optUser.isEmpty()) {
            recordLoginAttempt(null, null, "PASSWORD", "FAILED", "INVALID_CREDENTIALS", meta);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        User user = optUser.get();
        if (!"ACTIVE".equals(user.getStatus())) {
            recordLoginAttempt(user.getId(), null, "PASSWORD", "BLOCKED", "ACCOUNT_LOCKED", meta);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is locked. Please contact the website administrator.");
        }

        Instant now = Instant.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            recordLoginAttempt(user.getId(), null, "PASSWORD", "BLOCKED", "TEMP_LOCKED", meta);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many failed attempts. Please try again later.");
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            int nextAttempts = (user.getFailedLoginAttempts() == null ? 0 : user.getFailedLoginAttempts()) + 1;
            user.setFailedLoginAttempts(nextAttempts);
            if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(now.plus(LOCK_MINUTES, ChronoUnit.MINUTES));
            }
            userRepository.save(user);
            recordLoginAttempt(user.getId(), null, "PASSWORD", "FAILED", "INVALID_CREDENTIALS", meta);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(now);
        userRepository.save(user);

        return createSessionAndResponse(user, "PASSWORD", req.rememberMe(), meta);
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest req, HttpServletRequest httpReq) {
        RequestMeta meta = extractMeta(httpReq);
        GoogleIdTokenVerifierService.VerifiedGoogleAccount verified = googleVerifier.verify(req.idToken());

        Optional<AuthIdentity> existingIdentity =
            authIdentityRepository.findByProviderAndProviderSubject("GOOGLE", verified.sub());

        User user;
        if (existingIdentity.isPresent()) {
            user = userRepository.findById(existingIdentity.get().getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found."));
            if (!"ACTIVE".equals(user.getStatus()) || user.getDeletedAt() != null) {
                recordLoginAttempt(user.getId(), null, "GOOGLE", "BLOCKED", "ACCOUNT_LOCKED", meta);
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is locked. Please contact the website administrator.");
            }
        } else {
            // SRS 5.3: Never auto-link accounts solely because of matching email
            if (userRepository.existsByEmailIgnoreCase(verified.email())) {
                recordLoginAttempt(null, null, "GOOGLE", "BLOCKED", "EMAIL_EXISTS_UNLINKED", meta);
                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An account with this email already exists. Please sign in with your password and link Google in Account Security."
                );
            }

            user = new User();
            user.setEmail(verified.email());
            user.setPasswordHash(null);
            user.setFullName(verified.fullName());
            user.setAvatarUrl(verified.avatarUrl());
            user.setStatus("ACTIVE");
            if (verified.emailVerified()) {
                user.setEmailVerifiedAt(Instant.now());
            }
            user = userRepository.save(user);

            AuthIdentity identity = new AuthIdentity();
            identity.setUserId(user.getId());
            identity.setProvider("GOOGLE");
            identity.setProviderSubject(verified.sub());
            identity.setProviderEmail(verified.email());
            identity.setEmailVerified(verified.emailVerified());
            authIdentityRepository.save(identity);
        }

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        return createSessionAndResponse(user, "GOOGLE", req.rememberMe(), meta);
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest req) {
        String incomingHash = jwtTokenService.sha256Hex(req.refreshToken());
        Optional<UserSession> optSession = userSessionRepository.findByRefreshTokenHash(incomingHash);

        if (optSession.isEmpty()) {
            // Detect refresh token reuse after rotation
            userSessionRepository.findByPreviousRefreshTokenHash(incomingHash).ifPresent(reused -> {
                reused.setRevokedAt(Instant.now());
                reused.setRevokedReason("TOKEN_REUSE_DETECTED");
                userSessionRepository.save(reused);
                auditService.logUserEvent(
                    reused.getUserId(),
                    "AUTH_REFRESH_TOKEN_REUSE_DETECTED",
                    "USER_SESSION",
                    reused.getId(),
                    "BLOCKED",
                    "Refresh token reused after rotation"
                );
            });
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token.");
        }

        UserSession session = optSession.get();
        Instant now = Instant.now();
        if (session.getRevokedAt() != null || session.getExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session has expired or been revoked.");
        }

        User user = userRepository.findById(session.getUserId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found."));

        // Rotate refresh token while preserving the session expiry window (3d or 7d rememberMe)
        String nextRawRefresh = jwtTokenService.generateOpaqueToken();
        session.setPreviousRefreshTokenHash(session.getRefreshTokenHash());
        session.setRefreshTokenHash(jwtTokenService.sha256Hex(nextRawRefresh));
        session.setLastSeenAt(now);
        userSessionRepository.save(session);

        String accessToken = jwtTokenService.createAccessToken(user, session.getId());
        long remainingRefreshSec = Math.max(0, ChronoUnit.SECONDS.between(now, session.getExpiresAt()));

        return new AuthResponse(
            accessToken,
            nextRawRefresh,
            jwtTokenService.getAccessTokenTtlSeconds(),
            remainingRefreshSec,
            session.getExpiresAt(),
            session.getId(),
            new UserSummary(user.getId(), user.getEmail(), user.getFullName(), MediaStorageService.refreshIfSignedMediaUrl(user.getAvatarUrl())),
            "Token refreshed."
        );
    }

    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail).ifPresent(user -> {
            passwordResetTokenRepository.findTopByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
                .ifPresent(existing -> {
                    existing.setUsedAt(Instant.now());
                    passwordResetTokenRepository.save(existing);
                });
            String otp = jwtTokenService.generateSixDigitOtp();
            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setUserId(user.getId());
            resetToken.setTokenHash(jwtTokenService.sha256Hex(user.getId() + ":PWD_RESET:" + otp));
            resetToken.setExpiresAt(Instant.now().plus(OTP_EXPIRY_MINUTES, ChronoUnit.MINUTES));
            passwordResetTokenRepository.save(resetToken);
            emailOtpService.sendPasswordResetOtp(user.getEmail(), otp);
            auditService.logUserEvent(user.getId(), "AUTH_PASSWORD_RESET_REQUESTED", "USER", user.getId(), "SUCCESS", null);
        });

        // Always return generic response to prevent account enumeration (SRS 5.4)
        return new MessageResponse("If an account exists for this email, a 6-digit reset code has been sent.");
    }

    @Transactional(readOnly = true)
    public MessageResponse verifyResetOtp(VerifyResetOtpRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset code is invalid or expired."));

        PasswordResetToken resetToken = passwordResetTokenRepository
            .findTopByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset code is invalid or expired."));

        String expectedHash = jwtTokenService.sha256Hex(user.getId() + ":PWD_RESET:" + req.otp().trim());
        if (resetToken.getUsedAt() != null
            || resetToken.getExpiresAt().isBefore(Instant.now())
            || !expectedHash.equals(resetToken.getTokenHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset code is invalid or expired.");
        }

        return new MessageResponse("Reset code verified. You can now set a new password.");
    }

    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset code is invalid or expired."));

        PasswordResetToken resetToken = passwordResetTokenRepository
            .findTopByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset code is invalid or expired."));

        Instant now = Instant.now();
        String expectedHash = jwtTokenService.sha256Hex(user.getId() + ":PWD_RESET:" + req.otp().trim());
        if (resetToken.getUsedAt() != null
            || resetToken.getExpiresAt().isBefore(now)
            || !expectedHash.equals(resetToken.getTokenHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset code is invalid or expired.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        resetToken.setUsedAt(now);
        passwordResetTokenRepository.save(resetToken);

        // Revoke existing sessions on password reset
        List<UserSession> activeSessions = userSessionRepository.findAllByUserIdAndRevokedAtIsNull(user.getId());
        for (UserSession session : activeSessions) {
            session.setRevokedAt(now);
            session.setRevokedReason("PASSWORD_RESET");
        }
        userSessionRepository.saveAll(activeSessions);
        auditService.logUserEvent(user.getId(), "AUTH_PASSWORD_RESET_COMPLETED", "USER", user.getId(), "SUCCESS", null);

        return new MessageResponse("Password has been reset successfully. Please sign in with your new password.");
    }

    private void issueAndSendEmailVerificationOtp(Long userId, String email) {
        String otp = jwtTokenService.generateSixDigitOtp();
        EmailVerificationToken token = new EmailVerificationToken();
        token.setUserId(userId);
        token.setTokenHash(jwtTokenService.sha256Hex(userId + ":EMAIL_VERIFY:" + otp));
        token.setVerificationType("OTP");
        token.setFailedAttempts(0);
        token.setExpiresAt(Instant.now().plus(OTP_EXPIRY_MINUTES, ChronoUnit.MINUTES));
        emailVerificationTokenRepository.save(token);
        emailOtpService.sendVerificationOtp(email, otp);
    }

    private AuthResponse createSessionAndResponse(
        User user,
        String loginMethod,
        boolean rememberMe,
        RequestMeta meta
    ) {
        Instant now = Instant.now();
        long refreshTtlSeconds = jwtTokenService.getRefreshTokenTtlSeconds(rememberMe);
        Instant expiresAt = now.plusSeconds(refreshTtlSeconds);
        String rawRefreshToken = jwtTokenService.generateOpaqueToken();

        UserSession session = new UserSession();
        session.setUserId(user.getId());
        session.setTokenFamilyId(UUID.randomUUID().toString());
        session.setRefreshTokenHash(jwtTokenService.sha256Hex(rawRefreshToken));
        session.setDeviceId(meta.deviceId());
        session.setDeviceType(meta.deviceType());
        session.setDeviceName(meta.browser() + " on " + meta.os());
        IpGeolocationService.GeoLocation geo = ipGeolocationService.resolve(meta.ipAddress());
        session.setOperatingSystem(meta.os());
        session.setBrowser(meta.browser());
        session.setUserAgent(meta.userAgent());
        session.setIpAddress(meta.ipAddress());
        session.setLocationCountry(geo.country());
        session.setLocationRegion(geo.region());
        session.setLocationCity(geo.city());
        session.setLocationSource(geo.source());
        session.setLastSeenAt(now);
        session.setExpiresAt(expiresAt);
        session = userSessionRepository.save(session);

        recordLoginAttempt(user.getId(), session.getId(), loginMethod, "SUCCESS", null, meta, geo);

        String accessToken = jwtTokenService.createAccessToken(user, session.getId());
        return new AuthResponse(
            accessToken,
            rawRefreshToken,
            jwtTokenService.getAccessTokenTtlSeconds(),
            refreshTtlSeconds,
            expiresAt,
            session.getId(),
            new UserSummary(user.getId(), user.getEmail(), user.getFullName(), MediaStorageService.refreshIfSignedMediaUrl(user.getAvatarUrl())),
            "Signed in successfully."
        );
    }

    private void recordLoginAttempt(
        Long userId,
        Long sessionId,
        String method,
        String outcome,
        String failureReason,
        RequestMeta meta
    ) {
        recordLoginAttempt(userId, sessionId, method, outcome, failureReason, meta, ipGeolocationService.resolve(meta.ipAddress()));
    }

    private void recordLoginAttempt(
        Long userId,
        Long sessionId,
        String method,
        String outcome,
        String failureReason,
        RequestMeta meta,
        IpGeolocationService.GeoLocation geo
    ) {
        String deviceName = meta.browser() + " on " + meta.os();
        boolean suspicious = false;
        String suspiciousReason = null;
        if ("SUCCESS".equals(outcome) && userId != null && loginHistoryRepository.existsByUserIdAndOutcome(userId, "SUCCESS")) {
            boolean seenBefore = (meta.deviceId() != null && !meta.deviceId().isBlank())
                ? loginHistoryRepository.existsByUserIdAndOutcomeAndDeviceId(userId, "SUCCESS", meta.deviceId())
                : loginHistoryRepository.existsByUserIdAndOutcomeAndDeviceName(userId, "SUCCESS", deviceName);
            if (!seenBefore) {
                suspicious = true;
                suspiciousReason = "NEW_DEVICE";
            }
        }

        LoginHistory history = new LoginHistory();
        history.setUserId(userId);
        history.setSessionId(sessionId);
        history.setLoginMethod(method);
        history.setOutcome(outcome);
        history.setFailureReason(failureReason);
        history.setDeviceId(meta.deviceId());
        history.setDeviceType(meta.deviceType());
        history.setDeviceName(deviceName);
        history.setOperatingSystem(meta.os());
        history.setBrowser(meta.browser());
        history.setUserAgent(meta.userAgent());
        history.setIpAddress(meta.ipAddress());
        history.setLocationCountry(geo.country());
        history.setLocationRegion(geo.region());
        history.setLocationCity(geo.city());
        history.setLocationSource(geo.source());
        history.setSuspicious(suspicious);
        history.setSuspiciousReason(suspiciousReason);
        loginHistoryRepository.save(history);

        String auditAction = switch (outcome) {
            case "SUCCESS" -> "AUTH_LOGIN_SUCCESS";
            case "BLOCKED" -> "AUTH_LOGIN_BLOCKED";
            default -> "AUTH_LOGIN_FAILED";
        };
        auditService.logUserEvent(userId, auditAction, "USER_SESSION", sessionId, outcome, failureReason);

        if (suspicious && userId != null) {
            String loc = (geo.city() != null && !geo.city().isBlank())
                ? geo.city() + (geo.country() != null ? ", " + geo.country() : "")
                : (geo.country() != null ? geo.country() : "Không rõ vị trí");
            String detail = "Phát hiện đăng nhập mới từ " + deviceName + " (" + loc + ", IP: " + meta.ipAddress() + ").";
            if (notificationService != null) {
                notificationService.create(
                    userId,
                    "SECURITY_NEW_DEVICE",
                    "Đăng nhập từ thiết bị lạ",
                    detail,
                    "SECURITY",
                    sessionId
                );
            }
            if (notificationEmailService != null) {
                userRepository.findById(userId).ifPresent(u ->
                    notificationEmailService.sendSecurityAlertEmail(u.getEmail(), "Đăng nhập từ thiết bị lạ", detail)
                );
            }
        }
    }

    private RequestMeta extractMeta(HttpServletRequest req) {
        String ua = req.getHeader("User-Agent");
        if (ua == null) ua = "";
        if (ua.length() > 950) ua = ua.substring(0, 950);

        String ip = req.getHeader("X-Forwarded-For");
        if (ip != null && !ip.isBlank()) {
            ip = ip.split(",")[0].trim();
        } else {
            ip = req.getRemoteAddr();
        }
        if (ip != null && ip.length() > 45) ip = ip.substring(0, 45);

        String lower = ua.toLowerCase();
        String deviceType = lower.contains("tablet") || lower.contains("ipad")
            ? "TABLET"
            : lower.contains("mobile") || lower.contains("android") || lower.contains("iphone")
                ? "MOBILE"
                : "DESKTOP";
        String os = lower.contains("windows") ? "Windows"
            : lower.contains("mac os") ? "macOS"
            : lower.contains("android") ? "Android"
            : lower.contains("iphone") || lower.contains("ipad") ? "iOS"
            : lower.contains("linux") ? "Linux"
            : "Unknown";
        String browser = lower.contains("edg/") ? "Edge"
            : lower.contains("chrome/") ? "Chrome"
            : lower.contains("firefox/") ? "Firefox"
            : lower.contains("safari/") ? "Safari"
            : "Browser";

        String deviceId = req.getHeader("X-Device-Id");
        if (deviceId != null) {
            deviceId = deviceId.trim();
            if (deviceId.length() > 100) deviceId = deviceId.substring(0, 100);
            if (deviceId.isEmpty()) deviceId = null;
        }

        return new RequestMeta(ua, ip, deviceId, deviceType, os, browser);
    }

    private record RequestMeta(
        String userAgent,
        String ipAddress,
        String deviceId,
        String deviceType,
        String os,
        String browser
    ) {}
}
