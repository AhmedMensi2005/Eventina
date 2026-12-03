
package com.example.backend.registration;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.user.User;
import com.example.backend.user.Participant;
import com.example.backend.user.UserRepository;
import com.example.backend.ticket.TicketResponse;
import com.example.backend.ticket.TicketService;
import com.example.backend.registration.EventRegistration.RegistrationStatus;

@Service
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final TicketService ticketService;

    public RegistrationService(
            RegistrationRepository registrationRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            TicketService ticketService) {
        this.registrationRepository = registrationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.ticketService = ticketService;
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public TicketResponse approve(Long registrationId) {
        EventRegistration registration = registrationRepository.findByIdForUpdate(registrationId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Registration not found"));

        if (registration.getStatus() == RegistrationStatus.CANCELLED) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Cancelled registrations cannot be approved");
        }

        registration.setStatus(RegistrationStatus.CONFIRMED);
        return ticketService.issueForConfirmedRegistration(registrationId);
    }

    @Transactional
    @PreAuthorize("isAuthenticated()")
    public EventRegistration register(Long eventId, Long userId) {

        Event event = eventRepository.findById(eventId)
            .orElseThrow(() -> new IllegalArgumentException("Event not found."));

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found."));

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean staff = authentication.getAuthorities().stream().anyMatch(authority ->
            authority.getAuthority().equals("ROLE_ORGANIZER") || authority.getAuthority().equals("ROLE_ADMIN"));
        if (!staff && !user.getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new AccessDeniedException("You can only register your own account");
        }
        if (registrationRepository.existsByEventIdAndUserId(eventId, userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You are already registered for this event.");
        }
        if (!(user instanceof Participant participant)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only participant accounts can register for events.");
        }

        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(user);
        registration.setParticipant(participant);

        return registrationRepository.save(registration);
    }
}
