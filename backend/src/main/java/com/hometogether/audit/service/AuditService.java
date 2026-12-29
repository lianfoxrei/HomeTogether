package com.hometogether.audit.service;

import com.hometogether.audit.entity.AuditLog;
import com.hometogether.audit.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void logUserEvent(
        Long actorUserId,
        String action,
        String entityType,
        Long entityId,
        String result,
        String reason
    ) {
        log(actorUserId, "USER", actorUserId, action, entityType, entityId, null, null, result, reason);
    }

    @Transactional
    public void log(
        Long actorUserId,
        String scopeType,
        Long scopeId,
        String action,
        String entityType,
        Long entityId,
        String beforeJson,
        String afterJson,
        String result,
        String reason
    ) {
        AuditLog entry = new AuditLog();
        entry.setActorUserId(actorUserId);
        entry.setScopeType(scopeType);
        entry.setScopeId(scopeId);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setBeforeData(normalizeJson(beforeJson));
        entry.setAfterData(normalizeJson(afterJson));
        entry.setResult(result != null ? result : "SUCCESS");
        entry.setReason(reason);
        auditLogRepository.save(entry);
    }

    private String normalizeJson(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) return null;
        char first = trimmed.charAt(0);
        if (first == '{' || first == '[' || first == '"'
            || "true".equals(trimmed) || "false".equals(trimmed) || "null".equals(trimmed)
            || trimmed.matches("^-?\\d+(\\.\\d+)?([eE][+-]?\\d+)?$")) {
            return trimmed;
        }
        String escaped = trimmed
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\n", "\\n")
            .replace("\r", "\\r")
            .replace("\t", "\\t");
        return "\"" + escaped + "\"";
    }
}
