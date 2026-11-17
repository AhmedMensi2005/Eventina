package com.example.backend.schedule;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScheduleItemRepository extends JpaRepository<ScheduleItem, Long> {
//ta3ti list mta3 kol schedule 3andou id adheka w trier par startsAt mta3hom
    List<ScheduleItem> findByEventIdOrderByStartsAtAsc(Long eventId);

    // Find an activity only when its ID and its event's ID both match.
    Optional<ScheduleItem> findByIdAndEventId(Long itemId, Long eventId);
}
