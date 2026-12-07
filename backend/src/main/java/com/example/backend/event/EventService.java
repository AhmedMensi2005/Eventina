
package com.example.backend.event;

import java.util.List;
import java.util.Objects;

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
    public List<Event> getAvailableEvents() {
        return eventRepository.findAllByStatusAndPrivacyOrderByStartsAtAsc(
            Event.EventStatus.PUBLISHED,
            Event.Privacy.PUBLIC
        );
    }

    @Transactional(readOnly = true)
    public Event getAvailableEventById(Long id) {
        Event event = getEventById(id);

        if (event.getStatus() != Event.EventStatus.PUBLISHED
            || event.getPrivacy() != Event.Privacy.PUBLIC) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Event not found"
            );
        }

        return event;
    }

    @Transactional(readOnly = true)
    public List<Event> searchEvents(EventSearchCriteria criteria) {
        Objects.requireNonNull(
            criteria,
            "Search criteria must not be null"
        );

        if (criteria.dateFrom() != null
            && criteria.dateTo() != null
            && criteria.dateFrom().isAfter(criteria.dateTo())) {
            throw badRequest(
                "dateFrom must be before or equal to dateTo"
            );
        }

        return eventRepository.findAll(
            EventSpecifications.from(criteria)
        );
    }

    @Transactional(readOnly = true)
    public Event getEventById(Long id) {
        return eventRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Event not found"
            ));
    }

    public Event createEvent(Event event) {
        validateEvent(event);

        event.setId(null);

        if (event.getImageUrl() == null
            || event.getImageUrl().isBlank()) {
            event.setImageUrl("/images/event-cover.jpg");
        }

        return eventRepository.save(event);
    }

    public Event updateEvent(Long id, Event updatedEvent) {
        Event existingEvent = getEventById(id);

        validateEvent(updatedEvent);

        existingEvent.setTitle(updatedEvent.getTitle());
        existingEvent.setDescription(updatedEvent.getDescription());
        existingEvent.setWhyMeet(updatedEvent.getWhyMeet());

        existingEvent.replaceObjectives(
            updatedEvent.getObjectives()
        );

        existingEvent.setCategorie(updatedEvent.getCategorie());
        existingEvent.setLocation(updatedEvent.getLocation());

        existingEvent.setImageUrl(
            updatedEvent.getImageUrl() == null
                || updatedEvent.getImageUrl().isBlank()
                    ? "/images/event-cover.jpg"
                    : updatedEvent.getImageUrl()
        );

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
        validateRequiredText(
            event.getDescription(),
            "Description",
            Integer.MAX_VALUE
        );
        validateRequiredText(event.getCategorie(), "Category", 100);
        validateRequiredText(event.getLocation(), "Location", 255);

        if (event.getStartsAt() == null
            || event.getEndsAt() == null) {
            throw badRequest("Start and end dates are required");
        }

        if (!event.getEndsAt().isAfter(event.getStartsAt())) {
            throw badRequest(
                "End date must be after start date"
            );
        }

        if (event.getCapacity() == null
            || event.getCapacity() <= 0) {
            throw badRequest(
                "Capacity must be greater than zero"
            );
        }

        if (event.getObjectives() != null) {
            if (event.getObjectives().size() > 3) {
                throw badRequest(
                    "An event can have at most 3 objectives"
                );
            }

            for (EventObjective objective : event.getObjectives()) {
                if (objective == null) {
                    throw badRequest("Objective cannot be null");
                }

                validateRequiredText(
                    objective.getTitle(),
                    "Objective title",
                    150
                );

                validateRequiredText(
                    objective.getDescription(),
                    "Objective description",
                    Integer.MAX_VALUE
                );
            }
        }

        if (event.getStatus() == null) {
            throw badRequest("Status is required");
        }

        if (event.getPrivacy() == null) {
            throw badRequest("Privacy is required");
        }
    }

    private void validateRequiredText(
        String value,
        String field,
        int maxLength
    ) {
        if (value == null || value.isBlank()) {
            throw badRequest(field + " is required");
        }

        if (value.length() > maxLength) {
            throw badRequest(
                field + " must not exceed " + maxLength + " characters"
            );
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            message
        );
    }
}
