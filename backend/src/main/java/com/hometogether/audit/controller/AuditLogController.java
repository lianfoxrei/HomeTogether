package com.hometogether.audit.controller;

import com.hometogether.audit.entity.AuditLog;
import com.hometogether.audit.repository.AuditLogRepository;
import com.hometogether.auth.dto.SecurityDtos.PageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.genealogy.entity.Genealogy;
import com.hometogether.genealogy.entity.GenealogyFamily;
import com.hometogether.genealogy.repository.GenealogyFamilyRepository;
import com.hometogether.genealogy.repository.GenealogyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
public class AuditLogController {

    private final AuditLogRepository auditLogRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final GenealogyRepository genealogyRepository;
    private final GenealogyFamilyRepository genealogyFamilyRepository;

    @Autowired(required = false)
    private UserRepository userRepository;

    public AuditLogController(
        AuditLogRepository auditLogRepository,
        FamilyMemberRepository familyMemberRepository,
        GenealogyRepository genealogyRepository,
        GenealogyFamilyRepository genealogyFamilyRepository
    ) {
        this.auditLogRepository = auditLogRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.genealogyRepository = genealogyRepository;
        this.genealogyFamilyRepository = genealogyFamilyRepository;
    }

    public record AuditLogItem(
        Long id,
        Long actorUserId,
        String actorName,
        String scopeType,
        Long scopeId,
        String action,
        String entityType,
        Long entityId,
        String result,
        String reason,
        Instant createdAt
    ) {}

    @GetMapping("/api/families/{familyId}/audit-logs")
    public PageResponse<AuditLogItem> getFamilyAuditLogs(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) Instant cursorCreatedAt,
        @RequestParam(required = false) Long cursorId
    ) {
        familyMemberRepository
            .findByFamilyIdAndUserIdAndStatus(familyId, currentUser.userId(), "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
        return queryScope("FAMILY", familyId, currentUser.userId(), page, size, category, cursorCreatedAt, cursorId);
    }

    @GetMapping("/api/genealogies/{genealogyId}/audit-logs")
    public PageResponse<AuditLogItem> getGenealogyAuditLogs(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long genealogyId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(required = false) Instant cursorCreatedAt,
        @RequestParam(required = false) Long cursorId
    ) {
        Genealogy g = genealogyRepository.findByIdAndStatusAndDeletedAtIsNull(genealogyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Genealogy not found."));
        List<GenealogyFamily> links = genealogyFamilyRepository.findAllByGenealogyIdAndStatus(genealogyId, "ACTIVE");
        boolean isMember = Objects.equals(g.getOwnerUserId(), currentUser.userId())
            || links.stream().anyMatch(l -> Objects.equals(l.getRepresentativeUserId(), currentUser.userId()))
            || links.stream().anyMatch(l -> familyMemberRepository
                .findByFamilyIdAndUserIdAndStatus(l.getFamilyId(), currentUser.userId(), "ACTIVE").isPresent());
        if (!isMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this genealogy.");
        }
        return queryScope("GENEALOGY", genealogyId, currentUser.userId(), page, size, null, cursorCreatedAt, cursorId);
    }

    private PageResponse<AuditLogItem> queryScope(
        String scopeType,
        Long scopeId,
        Long viewerUserId,
        int page,
        int size,
        String category,
        Instant cursorCreatedAt,
        Long cursorId
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 200);
        if (cursorCreatedAt != null && cursorId != null) {
            PageRequest limit = PageRequest.of(0, safeSize);
            List<AuditLog> rows = "FAMILY_INFO_MEMBERS".equalsIgnoreCase(category)
                ? auditLogRepository.findFamilyGovernanceLogsAfterCursor(scopeType, scopeId, cursorCreatedAt, cursorId, limit)
                : "FAMILY".equalsIgnoreCase(scopeType)
                    ? auditLogRepository.findVisibleFamilyLogsAfterCursor(scopeType, scopeId, viewerUserId, cursorCreatedAt, cursorId, limit)
                    : auditLogRepository.findAllByScopeAfterCursor(scopeType, scopeId, cursorCreatedAt, cursorId, limit);
            List<AuditLogItem> items = mapWithActorNames(rows);
            return new PageResponse<>(items, 0, safeSize, items.size(), items.size() < safeSize ? 1 : 2);
        }
        Page<AuditLog> res = "FAMILY_INFO_MEMBERS".equalsIgnoreCase(category)
            ? auditLogRepository.findFamilyGovernanceLogs(scopeType, scopeId, PageRequest.of(safePage, safeSize))
            : "FAMILY".equalsIgnoreCase(scopeType)
                ? auditLogRepository.findVisibleFamilyLogs(scopeType, scopeId, viewerUserId, PageRequest.of(safePage, safeSize))
                : auditLogRepository.findAllByScopeTypeAndScopeIdOrderByCreatedAtDescIdDesc(scopeType, scopeId, PageRequest.of(safePage, safeSize));
        List<AuditLogItem> items = mapWithActorNames(res.getContent());
        return new PageResponse<>(items, res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages());
    }

    private List<AuditLogItem> mapWithActorNames(List<AuditLog> rows) {
        Set<Long> actorIds = rows.stream()
            .map(AuditLog::getActorUserId)
            .filter(Objects::nonNull)
            .collect(Collectors.toSet());
        Map<Long, String> names = (actorIds.isEmpty() || userRepository == null)
            ? Map.of()
            : userRepository.findAllById(actorIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u.getFullName() != null ? u.getFullName() : u.getEmail()));
        return rows.stream()
            .map(a -> new AuditLogItem(
                a.getId(),
                a.getActorUserId(),
                a.getActorUserId() != null ? names.get(a.getActorUserId()) : null,
                a.getScopeType(),
                a.getScopeId(),
                a.getAction(),
                a.getEntityType(),
                a.getEntityId(),
                a.getResult(),
                a.getReason(),
                a.getCreatedAt()
            ))
            .toList();
    }
}
