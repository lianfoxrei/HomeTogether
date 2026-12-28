package com.hometogether.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class TaskDtos {

    private TaskDtos() {}

    public record CreateTaskRequest(
        @NotBlank @Size(min = 1, max = 200) String title,
        @Size(max = 2000) String description,
        Long assignedTo,
        Instant dueAt,
        String priority,
        Boolean important
    ) {}

    public record UpdateTaskRequest(
        @Size(min = 1, max = 200) String title,
        @Size(max = 2000) String description,
        Long assignedTo,
        Boolean clearAssignee,
        Instant dueAt,
        Boolean clearDueAt,
        String status,
        String priority,
        Boolean important
    ) {}

    public record TaskItem(
        Long id,
        String title,
        String description,
        Long assignedTo,
        String assignedToName,
        Long createdBy,
        String createdByName,
        Instant dueAt,
        String status,
        String priority,
        boolean important,
        Instant completedAt,
        Instant createdAt,
        Instant deletedAt,
        boolean overdue,
        boolean canEdit
    ) {}
}
