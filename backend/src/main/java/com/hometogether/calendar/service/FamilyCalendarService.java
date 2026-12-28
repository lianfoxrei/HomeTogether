package com.hometogether.calendar.service;

import com.hometogether.audit.service.AuditService;
import com.hometogether.auth.dto.AuthDtos.MessageResponse;
import com.hometogether.auth.entity.User;
import com.hometogether.auth.repository.UserRepository;
import com.hometogether.auth.security.CurrentUser;
import com.hometogether.calendar.dto.CalendarDtos.*;
import com.hometogether.calendar.entity.EventParticipant;
import com.hometogether.calendar.entity.FamilyEvent;
import com.hometogether.calendar.repository.EventParticipantRepository;
import com.hometogether.calendar.repository.FamilyEventRepository;
import com.hometogether.family.entity.FamilyMember;
import com.hometogether.family.repository.FamilyMemberRepository;
import com.hometogether.family.repository.FamilyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class FamilyCalendarService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter DM_FMT = DateTimeFormatter.ofPattern("dd/MM");
    private static final DateTimeFormatter DMY_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FamilyEventRepository eventRepository;
    private final EventParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public FamilyCalendarService(
        FamilyRepository familyRepository,
        FamilyMemberRepository familyMemberRepository,
        FamilyEventRepository eventRepository,
        EventParticipantRepository participantRepository,
        UserRepository userRepository,
        AuditService auditService
    ) {
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.eventRepository = eventRepository;
        this.participantRepository = participantRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<EventItem> listEvents(CurrentUser currentUser, Long familyId, Instant from, Instant to) {
        return listEvents(currentUser, familyId, from, to, null, null);
    }

    @Transactional(readOnly = true)
    public List<EventItem> listEvents(
        CurrentUser currentUser,
        Long familyId,
        Instant from,
        Instant to,
        Integer year,
        Integer month
    ) {
        requireActiveFamilyMember(familyId, currentUser.userId());

        Instant effectiveFrom = from;
        Instant effectiveTo = to;
        YearMonth targetYm = null;
        if (year != null && month != null && month >= 1 && month <= 12) {
            targetYm = YearMonth.of(year, month);
            if (effectiveFrom == null) {
                effectiveFrom = targetYm.atDay(1).atStartOfDay(VN_ZONE).toInstant();
            }
            if (effectiveTo == null) {
                effectiveTo = targetYm.plusMonths(1).atDay(1).atStartOfDay(VN_ZONE).toInstant().minusMillis(1);
            }
        }

        List<FamilyEvent> events = eventRepository.findInRange(familyId, effectiveFrom, effectiveTo);
        List<EventItem> result = new ArrayList<>();

        if (!events.isEmpty()) {
            List<Long> ids = events.stream().map(FamilyEvent::getId).toList();
            List<EventParticipant> allParts = participantRepository.findAllByEventIdIn(ids);
            Map<Long, List<EventParticipant>> partsByEvent = allParts.stream()
                .collect(Collectors.groupingBy(EventParticipant::getEventId));

            Set<Long> userIds = new HashSet<>();
            events.forEach(e -> userIds.add(e.getCreatedBy()));
            allParts.forEach(p -> userIds.add(p.getUserId()));
            Map<Long, String> names = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getFullName));

            for (FamilyEvent e : events) {
                result.add(new EventItem(
                    e.getId(), e.getTitle(), e.getDescription(), e.getLocation(),
                    e.getStartAt(), e.getEndAt(), e.isAllDay(),
                    e.getCreatedBy(), names.getOrDefault(e.getCreatedBy(), ""),
                    e.getStatus(),
                    partsByEvent.getOrDefault(e.getId(), List.of()).stream()
                        .map(p -> new ParticipantItem(p.getUserId(), names.getOrDefault(p.getUserId(), ""), p.getResponseStatus()))
                        .toList(),
                    e.getCreatedAt(),
                    "EVENT",
                    false,
                    null
                ));
            }
        }

        // Merge virtual birthday events on the fly (zero recurring rows stored in family_events)
        result.addAll(buildVirtualBirthdayEvents(familyId, effectiveFrom, effectiveTo, targetYm));
        result.sort(Comparator.comparing(EventItem::startAt));
        return result;
    }

    private List<EventItem> buildVirtualBirthdayEvents(
        Long familyId,
        Instant from,
        Instant to,
        YearMonth targetYm
    ) {
        List<FamilyMember> members = familyMemberRepository.findAllByFamilyIdAndStatusOrderByJoinedAtAsc(familyId, "ACTIVE");
        if (members.isEmpty()) return List.of();
        List<Long> memberUserIds = members.stream().map(FamilyMember::getUserId).toList();
        List<User> users = userRepository.findAllById(memberUserIds);

        LocalDate rangeStart;
        LocalDate rangeEnd;
        if (targetYm != null) {
            rangeStart = targetYm.atDay(1);
            rangeEnd = targetYm.atEndOfMonth();
        } else if (from != null && to != null) {
            rangeStart = from.atZone(VN_ZONE).toLocalDate();
            rangeEnd = to.atZone(VN_ZONE).toLocalDate();
        } else {
            LocalDate now = LocalDate.now(VN_ZONE);
            rangeStart = now.withDayOfYear(1);
            rangeEnd = now.withDayOfYear(now.lengthOfYear());
        }

        List<EventItem> birthdays = new ArrayList<>();
        int startYear = rangeStart.getYear();
        int endYear = Math.min(rangeEnd.getYear(), startYear + 2);

        for (User u : users) {
            if (u.getDeletedAt() != null || u.getDateOfBirth() == null || !u.isShowBirthdayToFamily()) continue;
            LocalDate dob = u.getDateOfBirth();
            for (int y = startYear; y <= endYear; y++) {
                YearMonth ym = YearMonth.of(y, dob.getMonthValue());
                int safeDay = Math.min(dob.getDayOfMonth(), ym.lengthOfMonth());
                LocalDate bday = LocalDate.of(y, dob.getMonthValue(), safeDay);
                if (bday.isBefore(rangeStart) || bday.isAfter(rangeEnd)) continue;

                Instant startAt = bday.atStartOfDay(VN_ZONE).toInstant();
                Instant endAt = bday.plusDays(1).atStartOfDay(VN_ZONE).toInstant().minusSeconds(1);
                String desc;
                if (u.isHideBirthYear()) {
                    desc = "Sinh nhật: " + dob.format(DM_FMT);
                } else {
                    int age = y - dob.getYear();
                    desc = age > 0
                        ? "Sinh nhật lần thứ " + age + " (" + dob.format(DMY_FMT) + ")"
                        : "Sinh nhật: " + dob.format(DMY_FMT);
                }

                long virtualId = -((long) y * 1_000_000L + u.getId());
                birthdays.add(new EventItem(
                    virtualId,
                    "Sinh nhật " + u.getFullName(),
                    desc,
                    null,
                    startAt,
                    endAt,
                    true,
                    u.getId(),
                    u.getFullName(),
                    "ACTIVE",
                    List.of(),
                    startAt,
                    "BIRTHDAY",
                    true,
                    u.getId()
                ));
            }
        }
        return birthdays;
    }

    @Transactional
    public EventItem createEvent(CurrentUser currentUser, Long familyId, CreateEventRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        if ("VIEWER".equals(me.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot create events.");
        }
        if (req.endAt() != null && req.endAt().isBefore(req.startAt())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time.");
        }

        FamilyEvent e = new FamilyEvent();
        e.setFamilyId(familyId);
        e.setTitle(req.title().trim());
        e.setDescription(trimToNull(req.description()));
        e.setLocation(trimToNull(req.location()));
        e.setStartAt(req.startAt());
        e.setEndAt(req.endAt());
        e.setAllDay(req.allDay());
        e.setCreatedBy(currentUser.userId());
        e.setStatus("ACTIVE");
        e = eventRepository.save(e);

        List<ParticipantItem> participants = saveParticipants(familyId, e.getId(), req.participantUserIds());
        String creatorName = userRepository.findById(currentUser.userId()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_EVENT_CREATED", "FAMILY_EVENT", e.getId(), null, null, "SUCCESS", e.getTitle());

        return new EventItem(
            e.getId(), e.getTitle(), e.getDescription(), e.getLocation(),
            e.getStartAt(), e.getEndAt(), e.isAllDay(),
            e.getCreatedBy(), creatorName, e.getStatus(), participants, e.getCreatedAt(),
            "EVENT", false, null
        );
    }

    @Transactional
    public EventItem updateEvent(CurrentUser currentUser, Long familyId, Long eventId, UpdateEventRequest req) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyEvent e = eventRepository.findByIdAndFamilyIdAndDeletedAtIsNull(eventId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));

        boolean canEdit = me.isOwner() || me.hasAdminPrivilege()
            || (!"VIEWER".equals(me.getRole()) && Objects.equals(e.getCreatedBy(), currentUser.userId()));
        if (!canEdit) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to edit this event.");
        }

        if (req.title() != null && !req.title().isBlank()) e.setTitle(req.title().trim());
        if (req.description() != null) e.setDescription(trimToNull(req.description()));
        if (req.location() != null) e.setLocation(trimToNull(req.location()));
        if (req.startAt() != null) e.setStartAt(req.startAt());
        if (req.endAt() != null) e.setEndAt(req.endAt());
        if (req.allDay() != null) e.setAllDay(req.allDay());
        if (e.getEndAt() != null && e.getEndAt().isBefore(e.getStartAt())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time.");
        }
        e = eventRepository.save(e);

        List<ParticipantItem> participants;
        if (req.participantUserIds() != null) {
            participantRepository.deleteAllByEventId(e.getId());
            participants = saveParticipants(familyId, e.getId(), req.participantUserIds());
        } else {
            List<EventParticipant> existing = participantRepository.findAllByEventIdIn(List.of(e.getId()));
            Map<Long, String> names = userRepository.findAllById(existing.stream().map(EventParticipant::getUserId).toList())
                .stream().collect(Collectors.toMap(User::getId, User::getFullName));
            participants = existing.stream()
                .map(p -> new ParticipantItem(p.getUserId(), names.getOrDefault(p.getUserId(), ""), p.getResponseStatus()))
                .toList();
        }

        String creatorName = userRepository.findById(e.getCreatedBy()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_EVENT_UPDATED", "FAMILY_EVENT", e.getId(), null, null, "SUCCESS", e.getTitle());
        return new EventItem(
            e.getId(), e.getTitle(), e.getDescription(), e.getLocation(),
            e.getStartAt(), e.getEndAt(), e.isAllDay(),
            e.getCreatedBy(), creatorName, e.getStatus(), participants, e.getCreatedAt(),
            "EVENT", false, null
        );
    }

    @Transactional
    public MessageResponse deleteEvent(CurrentUser currentUser, Long familyId, Long eventId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyEvent e = eventRepository.findByIdAndFamilyIdAndDeletedAtIsNull(eventId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));

        boolean canDelete = me.isOwner() || me.hasAdminPrivilege()
            || (!"VIEWER".equals(me.getRole()) && Objects.equals(e.getCreatedBy(), currentUser.userId()));
        if (!canDelete) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this event.");
        }

        e.setStatus("CANCELLED");
        e.setDeletedAt(Instant.now());
        eventRepository.save(e);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_EVENT_DELETED", "FAMILY_EVENT", e.getId(), null, null, "SUCCESS", e.getTitle());
        return new MessageResponse("Event deleted.");
    }

    @Transactional(readOnly = true)
    public List<EventItem> listTrashedEvents(CurrentUser currentUser, Long familyId) {
        requireActiveFamilyMember(familyId, currentUser.userId());
        Instant cutoff = Instant.now().minus(30, java.time.temporal.ChronoUnit.DAYS);
        List<FamilyEvent> trashed = eventRepository.findAllByFamilyIdAndDeletedAtIsNotNullOrderByDeletedAtDesc(familyId).stream()
            .filter(e -> e.getDeletedAt() != null && e.getDeletedAt().isAfter(cutoff))
            .toList();
        if (trashed.isEmpty()) return List.of();
        Map<Long, String> names = userRepository.findAllById(
            trashed.stream().map(FamilyEvent::getCreatedBy).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(User::getId, User::getFullName));
        return trashed.stream().map(e -> new EventItem(
            e.getId(), e.getTitle(), e.getDescription(), e.getLocation(),
            e.getStartAt(), e.getEndAt(), e.isAllDay(),
            e.getCreatedBy(), names.getOrDefault(e.getCreatedBy(), ""),
            e.getStatus(), List.of(), e.getCreatedAt(), "EVENT", false, null
        )).toList();
    }

    @Transactional
    public EventItem restoreEvent(CurrentUser currentUser, Long familyId, Long eventId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyEvent e = eventRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(eventId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted event not found."));
        boolean canRestore = me.isOwner() || me.hasAdminPrivilege()
            || (!"VIEWER".equals(me.getRole()) && Objects.equals(e.getCreatedBy(), currentUser.userId()));
        if (!canRestore) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the event creator can restore this event.");
        }
        Instant cutoff = Instant.now().minus(30, java.time.temporal.ChronoUnit.DAYS);
        if (e.getDeletedAt() != null && e.getDeletedAt().isBefore(cutoff)) {
            throw new ResponseStatusException(HttpStatus.GONE, "Event has exceeded the 30-day trash retention period.");
        }
        e.setDeletedAt(null);
        e = eventRepository.save(e);
        String creatorName = userRepository.findById(e.getCreatedBy()).map(User::getFullName).orElse("");
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_EVENT_RESTORED", "FAMILY_EVENT", e.getId(), null, null, "SUCCESS", e.getTitle());
        return new EventItem(
            e.getId(), e.getTitle(), e.getDescription(), e.getLocation(),
            e.getStartAt(), e.getEndAt(), e.isAllDay(),
            e.getCreatedBy(), creatorName, e.getStatus(), List.of(), e.getCreatedAt(), "EVENT", false, null
        );
    }

    @Transactional
    public MessageResponse permanentDeleteEvent(CurrentUser currentUser, Long familyId, Long eventId) {
        FamilyMember me = requireActiveFamilyMember(familyId, currentUser.userId());
        FamilyEvent e = eventRepository.findByIdAndFamilyIdAndDeletedAtIsNotNull(eventId, familyId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Deleted event not found."));
        boolean canDelete = me.isOwner() || me.hasAdminPrivilege()
            || (!"VIEWER".equals(me.getRole()) && Objects.equals(e.getCreatedBy(), currentUser.userId()));
        if (!canDelete) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only OWNER, ADMIN, or the event creator can permanently delete this event.");
        }
        String title = e.getTitle();
        participantRepository.deleteAllByEventId(e.getId());
        eventRepository.delete(e);
        auditService.log(currentUser.userId(), "FAMILY", familyId, "FAMILY_EVENT_PERMANENTLY_DELETED", "FAMILY_EVENT", eventId, null, null, "SUCCESS", title);
        return new MessageResponse("Event permanently deleted.");
    }

    private List<ParticipantItem> saveParticipants(Long familyId, Long eventId, List<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) return List.of();
        Set<Long> unique = new HashSet<>(userIds);
        for (Long uid : unique) {
            if (familyMemberRepository.findByFamilyIdAndUserIdAndStatus(familyId, uid, "ACTIVE").isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Participant must be an active member of this family.");
            }
        }
        List<EventParticipant> saved = participantRepository.saveAll(unique.stream().map(uid -> {
            EventParticipant p = new EventParticipant();
            p.setEventId(eventId);
            p.setUserId(uid);
            p.setResponseStatus("PENDING");
            return p;
        }).toList());

        Map<Long, String> names = userRepository.findAllById(unique).stream()
            .collect(Collectors.toMap(User::getId, User::getFullName));
        return saved.stream()
            .map(p -> new ParticipantItem(p.getUserId(), names.getOrDefault(p.getUserId(), ""), p.getResponseStatus()))
            .toList();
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
