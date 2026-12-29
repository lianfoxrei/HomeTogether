package com.hometogether.task.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.dto.SecurityDtos.PageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.task.dto.TaskDtos.*;
import com.hometogether.task.service.FamilyTaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/families/{familyId}/tasks")
public class FamilyTaskController {

    private final FamilyTaskService taskService;

    public FamilyTaskController(FamilyTaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public PageResponse<TaskItem> listTasks(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String priority,
        @RequestParam(required = false) Long assigneeId,
        @RequestParam(required = false) Boolean assignedToMe,
        @RequestParam(required = false) Instant dueBefore,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "DUE_ASC") String sortBy,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        Long effectiveAssigneeId = Boolean.TRUE.equals(assignedToMe) ? currentUser.userId() : assigneeId;
        return taskService.listTasks(currentUser, familyId, status, priority, effectiveAssigneeId, dueBefore, q, sortBy, page, size);
    }

    @GetMapping("/trash")
    public List<TaskItem> listTrashedTasks(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return taskService.listTrashedTasks(currentUser, familyId);
    }

    @PostMapping("/{taskId}/restore")
    public TaskItem restoreTask(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long taskId
    ) {
        return taskService.restoreTask(currentUser, familyId, taskId);
    }

    @DeleteMapping("/{taskId}/permanent")
    public MessageResponse permanentDeleteTask(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long taskId
    ) {
        return taskService.permanentDeleteTask(currentUser, familyId, taskId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskItem createTask(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody CreateTaskRequest request
    ) {
        return taskService.createTask(currentUser, familyId, request);
    }

    @PatchMapping("/{taskId}")
    public TaskItem updateTask(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long taskId,
        @Valid @RequestBody UpdateTaskRequest request
    ) {
        return taskService.updateTask(currentUser, familyId, taskId, request);
    }

    @DeleteMapping("/{taskId}")
    public MessageResponse deleteTask(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long taskId
    ) {
        return taskService.deleteTask(currentUser, familyId, taskId);
    }
}
