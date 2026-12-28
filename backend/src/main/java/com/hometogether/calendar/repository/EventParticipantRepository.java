package com.hometogether.calendar.repository;

import com.hometogether.calendar.entity.EventParticipant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventParticipantRepository extends JpaRepository<EventParticipant, Long> {
    List<EventParticipant> findAllByEventIdIn(List<Long> eventIds);
    Optional<EventParticipant> findByEventIdAndUserId(Long eventId, Long userId);
    void deleteAllByEventId(Long eventId);
}
