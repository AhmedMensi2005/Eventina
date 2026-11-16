package com.example.backend.event;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class EventService {

    private final EventRepository eventRepository;

    public EventService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Transactional(readOnly = true)
    public List<Event> getAllEvents() {
        return eventRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Event getEventById(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Event not found"));
    }

    public Event createEvent(Event event) {
        validateEvent(event);
        // Creation must never reuse an ID supplied by the client.
        event.setId(null);
        return eventRepository.save(event);
    }

    public Event updateEvent(Long id, Event updatedEvent) {
        Event existingEvent = getEventById(id);
        validateEvent(updatedEvent);

        existingEvent.setTitle(updatedEvent.getTitle());
        existingEvent.setDescription(updatedEvent.getDescription());
        existingEvent.setObjectives(updatedEvent.getObjectives());
        existingEvent.setCategorie(updatedEvent.getCategorie());
        existingEvent.setLocation(updatedEvent.getLocation());
        existingEvent.setStartsAt(updatedEvent.getStartsAt());
        existingEvent.setEndsAt(updatedEvent.getEndsAt());
        existingEvent.setCapacity(updatedEvent.getCapacity());
        existingEvent.setStatus(updatedEvent.getStatus());
        existingEvent.setPrivacy(updatedEvent.getPrivacy());

        return eventRepository.save(existingEvent);
    }

    public void deleteEvent(Long id) {
        Event existingEvent = getEventById(id);
        eventRepository.delete(existingEvent);
    }

    private void validateEvent(Event event) {
        validateRequiredText(event.getTitle(), "Title", 150);
        validateRequiredText(event.getDescription(), "Description", Integer.MAX_VALUE);
        validateRequiredText(event.getCategorie(), "Category", 100);
        validateRequiredText(event.getLocation(), "Location", 255);

        if (event.getStartsAt() == null || event.getEndsAt() == null) {
            throw badRequest("Start and end dates are required");
        }
        if (!event.getEndsAt().isAfter(event.getStartsAt())) {
            throw badRequest("End date must be after start date");
        }
        if (event.getCapacity() == null || event.getCapacity() <= 0) {
            throw badRequest("Capacity must be greater than zero");
        }
        if (event.getStatus() == null) {
            throw badRequest("Status is required");
        }
        if (event.getPrivacy() == null) {
            throw badRequest("Privacy is required");
        }
    }

    private void validateRequiredText(String value, String field, int maxLength) {
        if (value == null || value.isBlank()) {
            throw badRequest(field + " is required");
        }
        if (value.length() > maxLength) {
            throw badRequest(field + " must not exceed " + maxLength + " characters");
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
