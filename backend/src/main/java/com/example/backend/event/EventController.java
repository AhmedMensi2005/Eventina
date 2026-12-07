package com.example.backend.event;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping({"/api/events", "/events"})
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<EventResponse> getAllEvents() {
        return eventService.getAllEvents().stream().map(EventResponse::from).toList();
    }

    /** Events visible in the participant catalogue. */
    @GetMapping("/available")
    public List<EventResponse> getAvailableEvents() {
        return eventService.getAvailableEvents().stream().map(EventResponse::from).toList();
    }

    @GetMapping("/search")
    public List<EventResponse> searchEvents(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Event.EventStatus status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateFrom,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateTo,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endsBefore) {
        return eventService.searchEvents(
                new EventSearchCriteria(search, category, status, dateFrom, dateTo, endsBefore))
                .stream().map(EventResponse::from).toList();
    }

    @GetMapping("/{id}")
    public EventResponse getEventById(@PathVariable("id") Long id) {
        return EventResponse.from(eventService.getEventById(id));
    }

    @GetMapping("/available/{id}")
    public EventResponse getAvailableEventById(@PathVariable("id") Long id) {
        return EventResponse.from(eventService.getAvailableEventById(id));
    }

    @PostMapping
    public ResponseEntity<EventResponse> createEvent(@RequestBody Event event) {
        Event createdEvent = eventService.createEvent(event);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(createdEvent.getId())
                .toUri();
        return ResponseEntity.created(location).body(EventResponse.from(createdEvent));
    }

    @PutMapping("/{id}")
    public EventResponse updateEvent(
            @PathVariable("id") Long id,
            @RequestBody Event event) {
        return EventResponse.from(eventService.updateEvent(id, event));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable("id") Long id) {
        eventService.deleteEvent(id);
        return ResponseEntity.noContent().build();
    }
}
