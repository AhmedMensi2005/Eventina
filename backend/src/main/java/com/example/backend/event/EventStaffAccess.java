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

/**
 * Central rule for staff access to an event.
 *
 * <p>Admins act on every event of their own company, managers only on the
 * events they manage, and organizers only on the events they are assigned to.
 * Participants never pass these checks.
 */
@Component
public class EventStaffAccess {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventStaffAccess(EventRepository eventRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    /** Returns the signed-in staff account, or refuses when it is not staff. */
    public User requireStaffAccount() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            throw denied();
        }

        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(this::denied);

        if (!isStaff(user)) {
            throw denied();
        }

        return user;
    }

    /**
     * Returns the event when the signed-in staff account may read and operate
     * on it (dashboard, registration review, check-in, schedule read).
     */
    public Event requireStaff(Long eventId) {
        User user = requireStaffAccount();
        Event event = findEvent(eventId);

        if (!canAccess(user, event)) {
            throw denied();
        }

        return event;
    }

    /**
     * Returns the event when the signed-in staff account may change it (event
     * details, schedule, join form). Organizers are read-only.
     */
    public Event requireManage(Long eventId) {
        User user = requireStaffAccount();
        Event event = findEvent(eventId);

        if (!canManage(user, event)) {
            throw denied();
        }

        return event;
    }

    /** Admins see their company, managers their own events, organizers their assignments. */
    public boolean canAccess(User user, Event event) {
        if (user instanceof Admin admin) {
            return sameCompany(admin.getCompany(), event.getCompany());
        }
        if (user instanceof Manager manager) {
            return event.getManager() != null
                    && event.getManager().getId().equals(manager.getId());
        }
        if (user instanceof Organizer organizer) {
            return event.getOrganizers().stream()
                    .anyMatch(assigned -> assigned.getId().equals(organizer.getId()));
        }
        return false;
    }

    /** Only admins and the event's manager may change an event. */
    public boolean canManage(User user, Event event) {
        if (user instanceof Admin admin) {
            return sameCompany(admin.getCompany(), event.getCompany());
        }
        if (user instanceof Manager manager) {
            return event.getManager() != null
                    && event.getManager().getId().equals(manager.getId());
        }
        return false;
    }

    /** Convenience for services that only hold the caller's e-mail. */
    public boolean canAccess(String email, Event event) {
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        return user != null && canAccess(user, event);
    }

    public boolean isStaff(User user) {
        return user instanceof Admin || user instanceof Manager || user instanceof Organizer;
    }

    public Company companyOf(User user) {
        if (user instanceof Admin admin) {
            return admin.getCompany();
        }
        if (user instanceof Manager manager) {
            return manager.getCompany();
        }
        if (user instanceof Organizer organizer) {
            return organizer.getCompany();
        }
        return null;
    }

    private Event findEvent(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Event not found"));
    }

    private static boolean sameCompany(Company first, Company second) {
        return first != null && second != null && first.getId().equals(second.getId());
    }

    private AccessDeniedException denied() {
        return new AccessDeniedException("You are not allowed to access this event");
    }
}
