package com.example.backend.event;

import com.example.backend.company.Company;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Allows only the admins, managers and organizers of an event's own company. */
@Component
public class EventStaffAccess {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventStaffAccess(EventRepository eventRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    /** Returns the event, or refuses when the signed-in user is not staff of its company. */
    public Event requireStaff(Long eventId) {
        // Check the user first, so outsiders cannot discover which event IDs exist.
        Company company = signedInStaffCompany();

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Event not found"));

        if (!event.getCompany().getId().equals(company.getId())) {
            throw denied();
        }
        return event;
    }

    // The company comes from the database record of the token's owner, never from the request.
    private Company signedInStaffCompany() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            throw denied();
        }

        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(this::denied);

        Company company = null;
        if (user instanceof Admin admin) company = admin.getCompany();
        else if (user instanceof Manager manager) company = manager.getCompany();
        else if (user instanceof Organizer organizer) company = organizer.getCompany();

        if (company == null) {
            throw denied();
        }
        return company;
    }

    private AccessDeniedException denied() {
        return new AccessDeniedException("Only staff of the event's company can do this");
    }
}
