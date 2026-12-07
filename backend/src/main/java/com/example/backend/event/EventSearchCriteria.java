package com.example.backend.event;

import java.time.LocalDateTime;

/** Optional URL criteria used by the event search endpoint. */
public record EventSearchCriteria(
        String search,
        String category,
        Event.EventStatus status,
        LocalDateTime dateFrom,
        LocalDateTime dateTo,
        LocalDateTime endsBefore) {
}
