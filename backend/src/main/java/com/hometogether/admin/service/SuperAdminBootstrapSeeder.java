package com.hometogether.admin.service;

import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Env-driven, idempotent SUPER_ADMIN bootstrapper.
 *
 * Reads SUPER_ADMIN_EMAILS (comma-separated) and SUPER_ADMIN_INITIAL_PASSWORD from
 * environment / .env (never hardcoded in source control or SQL migrations).
 *
 * Password safety:
 * - Creates missing SUPER_ADMIN accounts using BCrypt(SUPER_ADMIN_INITIAL_PASSWORD).
 * - For existing accounts, NEVER overwrites password_hash so admins can freely change
 *   their passwords in /admin/security and keep them across restarts.
 */
@Component
public class SuperAdminBootstrapSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SuperAdminBootstrapSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapEmailsRaw;
    private final String initialPassword;

    public SuperAdminBootstrapSeeder(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.admin.bootstrap-emails:}") String bootstrapEmailsRaw,
        @Value("${app.admin.bootstrap-initial-password:}") String initialPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapEmailsRaw = bootstrapEmailsRaw == null ? "" : bootstrapEmailsRaw;
        this.initialPassword = initialPassword == null ? "" : initialPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<String> emails = Arrays.stream(bootstrapEmailsRaw.split(","))
            .map(s -> s.trim().toLowerCase(Locale.ROOT))
            .filter(s -> !s.isBlank() && s.contains("@"))
            .distinct()
            .toList();
        if (emails.isEmpty()) {
            return;
        }

        int ensured = 0;
        for (String email : emails) {
            Optional<User> existing = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(email);
            if (existing.isPresent()) {
                User u = existing.get();
                boolean changed = false;
                if (!u.isSystemAdmin()) {
                    u.setSystemAdmin(true);
                    changed = true;
                }
                if (!"SUPER_ADMIN".equals(u.getSystemRole())) {
                    u.setSystemRole("SUPER_ADMIN");
                    changed = true;
                }
                if (!"ACTIVE".equals(u.getStatus())) {
                    u.setStatus("ACTIVE");
                    changed = true;
                }
                if (u.getDeletedAt() != null) {
                    u.setDeletedAt(null);
                    changed = true;
                }
                if (u.getEmailVerifiedAt() == null) {
                    u.setEmailVerifiedAt(Instant.now());
                    changed = true;
                }
                if (changed) {
                    userRepository.save(u);
                }
                ensured++;
                continue;
            }

            if (initialPassword.length() < 8) {
                log.warn("Skipping bootstrap creation for a SUPER_ADMIN account because SUPER_ADMIN_INITIAL_PASSWORD is empty or shorter than 8 characters.");
                continue;
            }

            String localPart = email.substring(0, email.indexOf('@')).replaceAll("[^a-z0-9_]", "");
            if (localPart.length() < 3) localPart = "admin" + localPart;
            String username = userRepository.existsByUsernameIgnoreCase(localPart) ? null : localPart;

            User u = new User();
            u.setEmail(email);
            u.setUsername(username);
            u.setPasswordHash(passwordEncoder.encode(initialPassword));
            u.setFullName("System Administrator");
            u.setStatus("ACTIVE");
            u.setSystemAdmin(true);
            u.setSystemRole("SUPER_ADMIN");
            u.setEmailVerifiedAt(Instant.now());
            userRepository.save(u);
            ensured++;
        }
        log.info("SuperAdminBootstrapSeeder verified {} SUPER_ADMIN account(s) from environment configuration.", ensured);
    }
}
