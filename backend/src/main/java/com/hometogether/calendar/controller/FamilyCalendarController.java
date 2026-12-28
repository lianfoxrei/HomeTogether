package com.hometogether.calendar.controller;

import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.calendar.dto.CalendarDtos.*;
import com.hometogether.calendar.service.FamilyCalendarService;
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
@RequestMapping("/api/families/{familyId}/events")
public class FamilyCalendarController {

    private final FamilyCalendarService calendarService;

    public FamilyCalendarController(FamilyCalendarService calendarService) {
        this.calendarService = calendarService;
    }

    @GetMapping
    public List<EventItem> listEvents(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @RequestParam(required = false) Instant from,
        @RequestParam(required = false) Instant to,
        @RequestParam(required = false) Integer year,
        @RequestParam(required = false) Integer month
    ) {
        return calendarService.listEvents(currentUser, familyId, from, to, year, month);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventItem createEvent(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @Valid @RequestBody CreateEventRequest request
    ) {
        return calendarService.createEvent(currentUser, familyId, request);
    }

    @PatchMapping("/{eventId}")
    public EventItem updateEvent(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long eventId,
        @Valid @RequestBody UpdateEventRequest request
    ) {
        return calendarService.updateEvent(currentUser, familyId, eventId, request);
    }

    @DeleteMapping("/{eventId}")
    public MessageResponse deleteEvent(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long eventId
    ) {
        return calendarService.deleteEvent(currentUser, familyId, eventId);
    }

    @GetMapping("/trash")
    public List<EventItem> listTrashedEvents(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId
    ) {
        return calendarService.listTrashedEvents(currentUser, familyId);
    }

    @PostMapping("/{eventId}/restore")
    public EventItem restoreEvent(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long eventId
    ) {
        return calendarService.restoreEvent(currentUser, familyId, eventId);
    }

    @DeleteMapping("/{eventId}/permanent")
    public MessageResponse permanentDeleteEvent(
        @AuthenticationPrincipal CurrentUser currentUser,
        @PathVariable Long familyId,
        @PathVariable Long eventId
    ) {
        return calendarService.permanentDeleteEvent(currentUser, familyId, eventId);
    }
}
