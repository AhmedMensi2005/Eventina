
package com.example.backend.registration;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.event.EventStaffAccess;
import com.example.backend.user.User;
import com.example.backend.user.Participant;
import com.example.backend.user.UserRepository;
import com.example.backend.ticket.TicketResponse;
import com.example.backend.ticket.Ticket;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.ticket.TicketService;
import com.example.backend.registration.dto.MyRegistrationResponse;
import com.example.backend.registration.EventRegistration.RegistrationStatus;

@Service
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final TicketService ticketService;
    private final TicketRepository ticketRepository;
    private final EventStaffAccess eventStaffAccess;

    public RegistrationService(
            RegistrationRepository registrationRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            TicketService ticketService,
            TicketRepository ticketRepository,
            EventStaffAccess eventStaffAccess) {
        this.registrationRepository = registrationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.ticketService = ticketService;
        this.ticketRepository = ticketRepository;
        this.eventStaffAccess = eventStaffAccess;
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN', 'MANAGER')")
    public TicketResponse approve(Long registrationId) {
        EventRegistration registration = registrationRepository.findByIdForUpdate(registrationId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Registration not found"));

        // Admins act on their company, managers on their events, organizers on
        // the events they are assigned to.
        eventStaffAccess.requireStaff(registration.getEvent().getId());

        if (registration.getStatus() == RegistrationStatus.CANCELLED) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Cancelled registrations cannot be approved");
        }

        registration.setStatus(RegistrationStatus.CONFIRMED);
        return ticketService.issueForConfirmedRegistration(registrationId);
    }

    @Transactional
    @PreAuthorize("hasRole('PARTICIPANT')")
    public EventRegistration register(Long eventId, String userEmail) {
        User user = userRepository.findByEmailIgnoreCase(userEmail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        return register(eventId, user.getId());
    }

    @Transactional
    @PreAuthorize("hasRole('PARTICIPANT')")
    public EventRegistration register(Long eventId, Long userId) {

        Event event = eventRepository.findById(eventId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        var authentication = SecurityContextHolder.getContext().getAuthentication();

        // Staff and admins never register. A participant may only register
        // their own account, never somebody else's.
        if (!(user instanceof Participant participant)
                || !user.getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new AccessDeniedException("You can only register your own participant account");
        }
        if (registrationRepository.existsByEventIdAndUserId(eventId, userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You are already registered for this event.");
        }

        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(user);
        registration.setParticipant(participant);

        return registrationRepository.save(registration);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN', 'MANAGER')")
    public List<RegistrationResponse> getRegistrationsByEvent(Long eventId) {
        // The participants list contains personal data, so it follows the
        // same event scope as the dashboard and check-in screens.
        eventStaffAccess.requireStaff(eventId);

        return registrationRepository.findByEventId(eventId).stream()
            .map(registration -> new RegistrationResponse(
                registration.getId(),
                registration.getUser().getFirstName(),
                registration.getUser().getLastName(),
                registration.getUser().getEmail(),
                registration.getStatus().name(),
                registration.getRegisteredAt()))
            .toList();
    }

    /** The registrations of the signed-in participant only; the account comes from the token. */
    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('PARTICIPANT')")
    public List<MyRegistrationResponse> getMyRegistrations(String userEmail) {
        return registrationRepository.findByUserEmailIgnoreCaseOrderByRegisteredAtDesc(userEmail).stream()
            .map(registration -> MyRegistrationResponse.from(registration,
                registration.getStatus() == RegistrationStatus.CONFIRMED
                    ? ticketRepository.findByRegistrationId(registration.getId())
                        .map(Ticket::getAccessToken).orElse(null)
                    : null))
            .toList();
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN', 'MANAGER')")
    public EventRegistration decline(Long registrationId) {
        EventRegistration registration = registrationRepository.findByIdForUpdate(registrationId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registration not found."));

        eventStaffAccess.requireStaff(registration.getEvent().getId());

        if (registration.getStatus() != RegistrationStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending registrations can be declined.");
        }

        registration.setStatus(RegistrationStatus.CANCELLED);
        return registrationRepository.save(registration);
    }
}
