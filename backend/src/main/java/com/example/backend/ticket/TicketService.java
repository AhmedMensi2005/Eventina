package com.example.backend.ticket;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.event.EventStaffAccess;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;

@Service
public class TicketService {
    private static final Logger log = LoggerFactory.getLogger(TicketService.class);

    private final TicketRepository ticketRepository;
    private final RegistrationRepository registrationRepository;
    private final TicketTokenGenerator tokenGenerator;
    private final ApplicationEventPublisher eventPublisher;
    private final EventStaffAccess eventStaffAccess;

    public TicketService(TicketRepository ticketRepository,
                         RegistrationRepository registrationRepository,
                         TicketTokenGenerator tokenGenerator,
                         ApplicationEventPublisher eventPublisher,
                         EventStaffAccess eventStaffAccess) {
        this.ticketRepository = ticketRepository;
        this.registrationRepository = registrationRepository;
        this.tokenGenerator = tokenGenerator;
        this.eventPublisher = eventPublisher;
        this.eventStaffAccess = eventStaffAccess;
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN', 'MANAGER')")
    public TicketResponse issueForConfirmedRegistration(Long registrationId) {
        // All issuance paths serialize on the registration, including repeated approvals.
        EventRegistration registration = registrationRepository.findByIdForUpdate(registrationId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Registration not found"));
        if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Only confirmed registrations can receive tickets");
        }

        Ticket ticket = ticketRepository.findByRegistrationId(registrationId)
            .orElseGet(() -> createTicket(registration));
        return TicketResponse.from(ticket);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public TicketResponse getByAccessToken(String accessToken, Authentication authentication) {
        Ticket ticket = ticketRepository.findByAccessToken(accessToken)
            .orElseThrow(TicketService::ticketNotFound);
        EventRegistration registration = ticket.getRegistration();
        // Status is checked on every retrieval, so cancellation invalidates existing tokens.
        if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
            throw ticketNotFound();
        }

        boolean staff = authentication.getAuthorities().stream()
            .anyMatch(authority -> authority.getAuthority().equals("ROLE_ORGANIZER")
                || authority.getAuthority().equals("ROLE_ADMIN")
                || authority.getAuthority().equals("ROLE_MANAGER"));
        if (staff) {
            // A staff account may only open tickets of events in its scope.
            if (!eventStaffAccess.canAccess(authentication.getName(), registration.getEvent())) {
                throw ticketNotFound();
            }
        } else if (!registration.getUser().getEmail().equalsIgnoreCase(authentication.getName())) {
            throw ticketNotFound();
        }

        return TicketResponse.from(ticket);
    }

    private Ticket createTicket(EventRegistration registration) {
        String accessToken = tokenGenerator.generate();
        String qrToken;
        do {
            qrToken = tokenGenerator.generate();
        } while (accessToken.equals(qrToken));

        // Flush within the approval transaction: constraint failures also roll back approval.
        Ticket ticket;
        try {
            ticket = ticketRepository.saveAndFlush(new Ticket(registration, accessToken, qrToken));
        } catch (DataIntegrityViolationException exception) {
            // Database exception details can contain both private token values.
            log.warn("Ticket persistence failed for registration id {}", registration.getId());
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ticket could not be created; retry approval");
        }
        eventPublisher.publishEvent(new TicketIssuedEvent(
            ticket.getId(), registration.getUser().getEmail(),
            registration.getUser().getFirstName() + " " + registration.getUser().getLastName(),
            registration.getEvent().getTitle(), registration.getEvent().getStartsAt(),
            registration.getEvent().getLocation(), ticket.getAccessToken()
        ));
        return ticket;
    }

    private static ResponseStatusException ticketNotFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found");
    }
}
