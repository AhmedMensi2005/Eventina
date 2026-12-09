package com.example.backend.schedule;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Read-only schedule of published public events, open to visitors who are not signed in. */
@RestController
@RequestMapping("/api/events/available/{eventId}/schedule")
public class PublicScheduleController {

    private final ScheduleItemService scheduleItemService;

    public PublicScheduleController(ScheduleItemService scheduleItemService) {
        this.scheduleItemService = scheduleItemService;
    }

    @GetMapping
    public List<PublicScheduleItemResponse> getSchedule(@PathVariable("eventId") Long eventId) {
        return scheduleItemService.getPublicSchedule(eventId).stream()
                .map(item -> new PublicScheduleItemResponse(item.getId(), item.getTitle(),
                        item.getDescription(), item.getStartsAt(), item.getEndsAt()))
                .toList();
    }

    /** Only what the page shows. The event itself and its staff are never serialized. */
    public record PublicScheduleItemResponse(
            Long id,
            String title,
            String description,
            LocalDateTime startsAt,
            LocalDateTime endsAt) {
    }
}
