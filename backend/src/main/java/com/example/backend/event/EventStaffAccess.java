package com.example.backend.event;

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

/** Allows only admin, manager and organizer accounts to manage an event. */
@Component
public class EventStaffAccess {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventStaffAccess(EventRepository eventRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    /** Returns the event, or refuses when the signed-in user is not a staff account. */
    public Event requireStaff(Long eventId) {
        // Check the user first, so outsiders cannot discover which event IDs exist.
        requireStaffAccount();

        // TODO: restore the company restriction: staff may only access events of their own company.
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Event not found"));
    }

    // The account type comes from the database record of the token's owner, never from the request.
    private void requireStaffAccount() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            throw denied();
        }

        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(this::denied);

        boolean staff = user instanceof Admin || user instanceof Manager || user instanceof Organizer;
        if (!staff) {
            throw denied();
        }
    }

    private AccessDeniedException denied() {
        return new AccessDeniedException("Only admins, managers and organizers can do this");
    }
}
