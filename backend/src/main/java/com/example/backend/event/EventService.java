
package com.example.backend.event;

import java.util.List;
import java.util.Objects;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.company.Company;
import com.example.backend.schedule.ScheduleItemRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;

@Service
@Transactional
public class EventService {

    private final EventRepository eventRepository;
    private final EventStaffAccess eventStaffAccess;
    private final ScheduleItemRepository scheduleItemRepository;
    private final EventClock eventClock;

    public EventService(
            EventRepository eventRepository,
            EventStaffAccess eventStaffAccess,
            ScheduleItemRepository scheduleItemRepository,
            EventClock eventClock) {
        this.eventRepository = eventRepository;
        this.eventStaffAccess = eventStaffAccess;
        this.scheduleItemRepository = scheduleItemRepository;
        this.eventClock = eventClock;
    }

    @Transactional(readOnly = true)
    public List<Event> getAllEvents() {
        User user = eventStaffAccess.requireStaffAccount();
        Company company = requiredCompany(user);

        if (user instanceof Admin) {
            return eventRepository.findByCompanyId(company.getId());
        }
        if (user instanceof Manager manager) {
            return eventRepository.findByCompanyIdAndManagerId(company.getId(), manager.getId());
        }
        if (user instanceof Organizer organizer) {
            return eventRepository.findByCompanyIdAndOrganizersId(company.getId(), organizer.getId());
        }

        throw denied();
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
        // Public participant details must not go through the staff scope.
        Event event = eventRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Event not found"
            ));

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

        User user = eventStaffAccess.requireStaffAccount();
        Company company = requiredCompany(user);
        Specification<Event> scope;

        if (user instanceof Admin) {
            scope = EventSpecifications.forCompany(company.getId());
        } else if (user instanceof Manager manager) {
            scope = EventSpecifications.forCompany(company.getId())
                .and(EventSpecifications.managedBy(manager.getId()));
        } else if (user instanceof Organizer organizer) {
            scope = EventSpecifications.forCompany(company.getId())
                .and(EventSpecifications.assignedTo(organizer.getId()));
        } else {
            throw denied();
        }

        return eventRepository.findAll(
            scope.and(EventSpecifications.from(criteria))
        );
    }

    @Transactional(readOnly = true)
    public Event getEventById(Long id) {
        // Admin area details: only staff whose scope contains this event.
        return eventStaffAccess.requireStaff(id);
    }

    public Event createEvent(Event event) {
        User user = eventStaffAccess.requireStaffAccount();

        // Organizers work on assigned events; they never create events.
        if (!(user instanceof Admin) && !(user instanceof Manager)) {
            throw denied();
        }

        validateEvent(event);

        // The company always comes from the signed-in account, never from the
        // request, so one company cannot create events for another.
        event.setCompany(requiredCompany(user));

        // A manager owns the events they create.
        if (user instanceof Manager manager) {
            event.setManager(manager);
        }

        // Creation must never reuse an ID supplied by the client.
        event.setId(null);

        if (event.getImageUrl() == null
            || event.getImageUrl().isBlank()) {
            event.setImageUrl("/images/eventina-logo.svg");
        }

        return eventRepository.save(event);
    }

    private Company requiredCompany(User user) {
        Company company = eventStaffAccess.companyOf(user);
        if (company == null) {
            throw badRequest("A company is required to create an event. The signed-in account has no company.");
        }
        return company;
    }

    public Event updateEvent(Long id, Event updatedEvent) {
        Event existingEvent = eventStaffAccess.requireManage(id);

        // Event information is locked once the event has started.
        if (existingEvent.getStartsAt() != null
                && !eventClock.now().isBefore(existingEvent.getStartsAt())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "An event can no longer be edited after its start date."
            );
        }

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
                    ? "/images/eventina-logo.svg"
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
        Event existingEvent = eventStaffAccess.requireManage(id);
        // Sessions point to the event, so they go first. Both deletes share this transaction.
        scheduleItemRepository.deleteByEventId(id);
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

    private AccessDeniedException denied() {
        return new AccessDeniedException("You are not allowed to manage events for this account");
    }
}
