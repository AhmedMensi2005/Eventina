package com.example.backend.schedule;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScheduleItemRepository extends JpaRepository<ScheduleItem, Long> {
    // Return all activities for the selected event, ordered by start time.
    List<ScheduleItem> findByEventIdOrderByStartsAtAsc(Long eventId);

    // Find an activity only when its ID and its event's ID both match.
    Optional<ScheduleItem> findByIdAndEventId(Long itemId, Long eventId);

    // Delete every activity of an event; call it inside the transaction that deletes the event.
    void deleteByEventId(Long eventId);
}
