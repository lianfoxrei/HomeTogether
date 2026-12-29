package com.hometogether.task.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.dto.SecurityDtos.PageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import com.hometogether.task.dto.TaskDtos.*;
import com.hometogether.task.entity.FamilyTask;
import com.hometogether.task.repository.FamilyTaskRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class FamilyTaskService {

    private static final Set<String> VALID_STATUSES = Set.of("TODO", "IN_PROGRESS", "COMPLETED", "CANCELLED");
    private static final Set<String> VALID_PRIORITIES = Set.of("LOW", "MEDIUM", "HIGH", "URGENT");
    private static final long TRASH_RETENTION_DAYS = 30L;

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FamilyTaskRepository taskRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public FamilyTaskService(
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        FamilyTaskRepository taskRepository,
        UserRepository userRepository,
        AuditService auditService
    ) {
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskItem> listTasks(
        CurrentUser currentUser,
        Long familyId,
        String status,
        String priority,
        Long assigneeId,
        Instant dueBefore,
        String q,
        String sortBy,
        int page,
        int size
    ) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        String cleanStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String cleanPriority = (priority == null || priority.isBlank()) ? null : priority.trim().toUpperCase();
        String cleanQ = (q == null || q.isBlank()) ? null : q.trim();
        String cleanSort = (sortBy == null || sortBy.isBlank()) ? "DUE_ASC" : sortBy.trim().toUpperCase();
        Instant now = Instant.now();

        Page<FamilyTask> result = taskRepository.findFiltered(
            familyId, cleanStatus, cleanPriority, assigneeId, dueBefore, cleanQ, now, cleanSort, PageRequest.of(safePage, safeSize)
        );
        List<FamilyTask> tasks = result.getContent();
        if (tasks.isEmpty()) {
            return new PageResponse<>(List.of(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
        }

        Set<Long> userIds = new HashSet<>();
        for (FamilyTask t : tasks) {
            userIds.add(t.getCreatedBy());
            userIds.addAll(resolveAssigneeIds(t));
        }
        Map<Long, String> names = userRepository.findAllById(userIds).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));

        List<TaskItem> items = tasks.stream()
            .map(t -> {
                List<Long> ids = resolveAssigneeIds(t);
                List<String> aNames = ids.stream().map(id -> names.getOrDefault(id, "")).filter(s -> !s.isBlank()).toList();
                Long primary = ids.isEmpty() ? null : ids.get(0);
                String primaryName = aNames.isEmpty() ? null : String.join(", ", aNames);
                return new TaskItem(
                    t.getId(), t.getTitle(), t.getDescription(),
                    primary, primaryName, ids, aNames,
                    t.getCreatedBy(), names.getOrDefault(t.getCreatedBy(), ""),
                    t.getDueAt(), t.getStatus(), t.getPriority(), t.isImportant(),
                    t.getCompletedAt(), t.getCreatedAt(), t.getDeletedAt(),
                    isOverdue(t, now),
                    canEditTaskMeta(me, t)
                );
            })
            .toList();

        return new PageResponse<>(items, result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public List<TaskItem> listTrashedTasks(CurrentUser currentUser, Long familyId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, java.time.temporal.ChronoUnit.DAYS);
        return taskRepository.findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(familyId).stream()
            .filter(t -> t.getDeletedAt() != null && t.getDeletedAt().isAfter(cutoff))
            .map(t -> toItem(t, me))
            .toList();
    }

    @Transactional
    public TaskItem restoreTask(CurrentUser currentUser, Long familyId, Long taskId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyTask t = taskRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(taskId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted task not found."));
        if (!canEditTaskMeta(me, t)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the task creator can restore this task.");
        }
        Instant cutoff = Instant.now().minus(TRASH_RETENTION_DAYS, java.time.temporal.ChronoUnit.DAYS);
        if (t.getDeletedAt() != null && t.getDeletedAt().isBefore(cutoff)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Task has exceeded the 30-day trash retention period.");
        }
        t.setDeletedAt(null);
        t = taskRepository.save(t);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_TASK_RESTORED", "FAMILY_TASK", t.getId(), null, null, "SUCCESS", t.getTitle());
        return toItem(t, me);
    }

    @Transactional
    public MessageResponse permanentDeleteTask(CurrentUser currentUser, Long familyId, Long taskId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyTask t = taskRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(taskId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted task not found."));
        if (!canEditTaskMeta(me, t)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the task creator can permanently delete this task.");
        }
        String title = t.getTitle();
        taskRepository.delete(t);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_TASK_PERMANENTLY_DELETED", "FAMILY_TASK", taskId, null, null, "SUCCESS", title);
        return new MessageResponse("Task permanently deleted.");
    }

    @Transactional
    public TaskItem createTask(CurrentUser currentUser, Long familyId, CreateTaskRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        if ("VIEWER".equals(me.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot create tasks.");
        }
        List<Long> assigneeIds = normalizeAssigneeIds(req.assignedToIds(), req.assignedTo());
        for (Long uid : assigneeIds) {
            validateActiveAssignee(familyId, uid);
        }

        FamilyTask t = new FamilyTask();
        t.setFamilyId(familyId);
        t.setTitle(req.title().trim());
        t.setDescription(trimToNull(req.description()));
        t.setAssignedTo(assigneeIds.isEmpty() ? null : assigneeIds.get(0));
        t.setAssigneeIdsJson(toAssigneeIdsJson(assigneeIds));
        t.setCreatedBy(currentUser.userId());
        t.setDueAt(req.dueAt());
        t.setStatus("TODO");
        t.setPriority(normalizePriority(req.priority()));
        t.setImportant(Boolean.TRUE.equals(req.important()));
        t = taskRepository.save(t);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_TASK_CREATED", "FAMILY_TASK", t.getId(), null, null, "SUCCESS", t.getTitle());
        return toItem(t, me);
    }

    @Transactional
    public TaskItem updateTask(CurrentUser currentUser, Long familyId, Long taskId, UpdateTaskRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyTask t = taskRepository.findByIdAndFamilyIdAndDeletedAtIsNull(taskId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        boolean canEditMeta = canEditTaskMeta(me, t);
        boolean isAssignee = !"VIEWER".equals(me.getRole()) && resolveAssigneeIds(t).contains(currentUser.userId());
        boolean editingMeta = req.title() != null
            || req.description() != null
            || req.assignedTo() != null
            || req.assignedToIds() != null
            || Boolean.TRUE.equals(req.clearAssignee())
            || req.dueAt() != null
            || Boolean.TRUE.equals(req.clearDueAt())
            || req.priority() != null
            || req.important() != null;

        if (editingMeta && !canEditMeta) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the task creator can edit task details.");
        }
        if (!canEditMeta && !isAssignee) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to update this task.");
        }

        if (req.title() != null && !req.title().isBlank()) t.setTitle(req.title().trim());
        if (req.description() != null) t.setDescription(trimToNull(req.description()));
        if (Boolean.TRUE.equals(req.clearAssignee())) {
            t.setAssignedTo(null);
            t.setAssigneeIdsJson(null);
        } else if (req.assignedToIds() != null) {
            List<Long> ids = normalizeAssigneeIds(req.assignedToIds(), null);
            for (Long uid : ids) validateActiveAssignee(familyId, uid);
            t.setAssignedTo(ids.isEmpty() ? null : ids.get(0));
            t.setAssigneeIdsJson(toAssigneeIdsJson(ids));
        } else if (req.assignedTo() != null) {
            validateActiveAssignee(familyId, req.assignedTo());
            t.setAssignedTo(req.assignedTo());
            t.setAssigneeIdsJson(toAssigneeIdsJson(List.of(req.assignedTo())));
        }
        if (Boolean.TRUE.equals(req.clearDueAt())) {
            t.setDueAt(null);
        } else if (req.dueAt() != null) {
            t.setDueAt(req.dueAt());
        }
        if (req.priority() != null && !req.priority().isBlank()) {
            t.setPriority(normalizePriority(req.priority()));
        }
        if (req.important() != null) {
            t.setImportant(req.important());
        }
        if (req.status() != null && !req.status().isBlank()) {
            String next = req.status().trim().toUpperCase();
            if (!VALID_STATUSES.contains(next)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid task status.");
            }
            t.setStatus(next);
            if ("COMPLETED".equals(next)) {
                if (t.getCompletedAt() == null) t.setCompletedAt(Instant.now());
            } else {
                t.setCompletedAt(null);
            }
        }
        t = taskRepository.save(t);

        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_TASK_UPDATED", "FAMILY_TASK", t.getId(), null, null, "SUCCESS", t.getTitle() + " (" + t.getStatus() + ")");
        return toItem(t, me);
    }

    @Transactional
    public MessageResponse deleteTask(CurrentUser currentUser, Long familyId, Long taskId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyTask t = taskRepository.findByIdAndFamilyIdAndDeletedAtIsNull(taskId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        boolean canDelete = me.isOwner() || me.hasAdminPrivilege()
            || (!"VIEWER".equals(me.getRole()) && Objects.equals(t.getCreatedBy(), currentUser.userId()));
        if (!canDelete) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this task.");
        }

        t.setDeletedAt(Instant.now());
        taskRepository.save(t);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_TASK_DELETED", "FAMILY_TASK", t.getId(), null, null, "SUCCESS", t.getTitle());
        return new MessageResponse("Task deleted.");
    }

    private TaskItem toItem(FamilyTask t, FamilyMember me) {
        List<Long> ids = resolveAssigneeIds(t);
        Set<Long> lookup = new HashSet<>(ids);
        lookup.add(t.getCreatedBy());
        Map<Long, String> names = userRepository.findAllById(lookup).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));
        String creatorName = names.getOrDefault(t.getCreatedBy(), "");
        List<String> aNames = ids.stream().map(id -> names.getOrDefault(id, "")).filter(s -> !s.isBlank()).toList();
        Long primary = ids.isEmpty() ? null : ids.get(0);
        String primaryName = aNames.isEmpty() ? null : String.join(", ", aNames);
        return new TaskItem(
            t.getId(), t.getTitle(), t.getDescription(),
            primary, primaryName, ids, aNames,
            t.getCreatedBy(), creatorName,
            t.getDueAt(), t.getStatus(), t.getPriority(), t.isImportant(),
            t.getCompletedAt(), t.getCreatedAt(), t.getDeletedAt(),
            isOverdue(t, Instant.now()),
            canEditTaskMeta(me, t)
        );
    }

    private List<Long> normalizeAssigneeIds(List<Long> multi, Long single) {
        java.util.LinkedHashSet<Long> set = new java.util.LinkedHashSet<>();
        if (multi != null) {
            for (Long id : multi) {
                if (id != null && id > 0) set.add(id);
            }
        } else if (single != null && single > 0) {
            set.add(single);
        }
        return List.copyOf(set);
    }

    private String toAssigneeIdsJson(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return null;
        return "[" + ids.stream().map(String::valueOf).collect(Collectors.joining(",")) + "]";
    }

    private List<Long> resolveAssigneeIds(FamilyTask t) {
        java.util.LinkedHashSet<Long> set = new java.util.LinkedHashSet<>();
        String raw = t.getAssigneeIdsJson();
        if (raw != null && !raw.isBlank()) {
            String stripped = raw.replace("[", "").replace("]", "").trim();
            if (!stripped.isEmpty()) {
                for (String part : stripped.split(",")) {
                    try {
                        long id = Long.parseLong(part.trim());
                        if (id > 0) set.add(id);
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        if (set.isEmpty() && t.getAssignedTo() != null) {
            set.add(t.getAssignedTo());
        }
        return List.copyOf(set);
    }

    private String normalizePriority(String raw) {
        if (raw == null || raw.isBlank()) return "MEDIUM";
        String p = raw.trim().toUpperCase();
        if (!VALID_PRIORITIES.contains(p)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid priority. Must be LOW, MEDIUM, HIGH, or URGENT.");
        }
        return p;
    }

    private boolean isOverdue(FamilyTask t, Instant now) {
        if (t.getDueAt() == null) return false;
        if ("COMPLETED".equals(t.getStatus()) || "CANCELLED".equals(t.getStatus())) return false;
        return t.getDueAt().isBefore(now);
    }

    private boolean canEditTaskMeta(FamilyMember me, FamilyTask t) {
        if (me.isOwner() || me.hasAdminPrivilege()) return true;
        return !"VIEWER".equals(me.getRole()) && Objects.equals(t.getCreatedBy(), me.getUserId());
    }

    private void validateActiveAssignee(Long familyId, Long assigneeUserId) {
        if (familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, assigneeUserId, "ACTIVE").isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignee must be an active member of this family.");
        }
    }

    private FamilyMember requireActiveFamilyMember(Long familyId, Long userId) {
        familyRepository.findByIdAndStatusAndDeletedAtIsNull(familyId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family not found."));
        return familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, userId, "ACTIVE")
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this family."));
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }
}
