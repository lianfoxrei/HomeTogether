package com.hometogether.genealogy.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import com.hometogether.notification.service.NotificationService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Policy P7: Genealogy OWNER inactivity succession check.
 * Sends reminders at 75, 85, and 90 days of owner inactivity.
 * After 90 days, transfers ownership to the longest-serving representative ADMIN.
 */
@Component
public class GenealogySuccessionScheduler {

    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public GenealogySuccessionScheduler(
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository,
        UserRepository userRepository,
        NotificationService notificationService,
        AuditService auditService
    ) {
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Scheduled(cron = "0 0 2 * * *")
    @Transactional
    public void evaluateInactivity() {
        Instant now = Instant.now();
        List<Genealogy> activeGenealogies = genealogyRepository.findAll().stream()
            .filter(g -> "ACTIVE".equals(g.getStatus()) && g.getDeletedAt() == null)
            .toList();

        for (Genealogy g : activeGenealogies) {
            User owner = userRepository.findById(g.getOwnerUserId()).orElse(null);
            if (owner == null) continue;
            Instant lastActive = owner.getLastLoginAt() != null ? owner.getLastLoginAt() : owner.getCreatedAt();
            if (lastActive == null) continue;

            long inactiveDays = Duration.between(lastActive, now).toDays();
            if (inactiveDays == 75 || inactiveDays == 85 || inactiveDays == 90) {
                notificationService.create(
                    owner.getId(),
                    "GENEALOGY_SUCCESSION_REMINDER",
                    "Nhắc nhở hoạt động chủ gia phả (" + inactiveDays + " ngày)",
                    "Tài khoản của bạn đã không hoạt động " + inactiveDays + " ngày. Sau 90 ngày, quyền chủ gia phả \"" + g.getName() + "\" sẽ được chuyển giao theo quy định.",
                    "GENEALOGY",
                    g.getId()
                );
            } else if (inactiveDays > 90) {
                List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(g.getId(), "ACTIVE");
                links.stream()
                    .filter(l -> !Objects.equals(l.getRepresentativeUserId(), g.getOwnerUserId()))
                    .min(Comparator.comparing(GenealogyFamily::getLinkedAt))
                    .ifPresent(longestAdmin -> {
                        Long oldOwner = g.getOwnerUserId();
                        g.setOwnerUserId(longestAdmin.getRepresentativeUserId());
                        genealogyRepository.save(g);
                        auditService.log(
                            longestAdmin.getRepresentativeUserId(), "GENEALOGY", g.getId(),
                            "GENEALOGY_OWNER_AUTO_SUCCESSION", "GENEALOGY", g.getId(),
                            null, null, "SUCCESS", "Owner #" + oldOwner + " inactive > 90 days"
                        );
                        notificationService.create(
                            longestAdmin.getRepresentativeUserId(),
                            "GENEALOGY_SUCCESSION_COMPLETED",
                            "Bạn đã tiếp nhận quyền chủ gia phả",
                            "Quyền chủ gia phả \"" + g.getName() + "\" đã được chuyển giao tự động sau 90 ngày không hoạt động.",
                            "GENEALOGY",
                            g.getId()
                        );
                    });
            }
        }
    }
}
