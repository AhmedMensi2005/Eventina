package com.example.backend.event;

import java.time.LocalDateTime;
import java.util.List;

/** Event API data, without recursively serializing company and staff entities. */
public record EventResponse(
        Long id,
        String title,
        String description,
        String whyMeet,
        List<EventObjective> objectives,
        String categorie,
        String location,
        String imageUrl,
        LocalDateTime startsAt,
        LocalDateTime endsAt,
        Integer capacity,
        Event.EventStatus status,
        Event.Privacy privacy,
        Long companyId,
        String companyName) {

    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(), event.getTitle(), event.getDescription(),
                event.getWhyMeet(), List.copyOf(event.getObjectives()),
                event.getCategorie(), event.getLocation(), event.getImageUrl(),
                event.getStartsAt(), event.getEndsAt(), event.getCapacity(),
                event.getStatus(), event.getPrivacy(),
                event.getCompany() == null ? null : event.getCompany().getId(),
                event.getCompany() == null ? null : event.getCompany().getName());
    }
}
