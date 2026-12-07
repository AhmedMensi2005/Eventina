package com.example.backend.event;

import java.time.LocalDateTime;

/** Event API data, without recursively serializing company and staff entities. */
public record EventResponse(
        Long id,
        String title,
        String description,
        String objectives,
        String categorie,
        String location,
        String imageUrl,
        LocalDateTime startsAt,
        LocalDateTime endsAt,
        Integer capacity,
        Event.EventStatus status,
        Event.Privacy privacy,
        Long companyId) {

    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(), event.getTitle(), event.getDescription(), event.getObjectives(),
                event.getCategorie(), event.getLocation(), event.getImageUrl(),
                event.getStartsAt(), event.getEndsAt(), event.getCapacity(),
                event.getStatus(), event.getPrivacy(), event.getCompany().getId());
    }
}
