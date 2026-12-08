package com.example.backend.checkin;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Locale;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.ticket.Ticket;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

@Service
public class CheckInService {
    private final CheckInRepository checkIns;
    private final TicketRepository tickets;
    private final RegistrationRepository registrations;
    private final EventRepository events;
    private final UserRepository users;

    public CheckInService(CheckInRepository checkIns, TicketRepository tickets,
            RegistrationRepository registrations, EventRepository events, UserRepository users) {
        this.checkIns = checkIns;
        this.tickets = tickets;
        this.registrations = registrations;
        this.events = events;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public CheckInResponse verify(Long eventId, CheckInRequest request) {
        authorize(eventId);
        validate(request);
        Ticket ticket = resolveTicket(request);
        requireEvent(ticket, eventId);
        CheckIn existing = checkIns.findByTicketId(ticket.getId()).orElse(null);
        if (existing == null) requireEligible(ticket);
        return CheckInResponse.from(ticket, existing);
    }

    @Transactional
    public CheckInResponse confirm(Long eventId, CheckInRequest request) {
        User operator = authorize(eventId);
        validate(request);
        Long registrationId = registrationId(request);
        // Read only the ID first, then lock/load the registration. Loading the entity before
        // waiting could leave stale eligibility in the persistence context after a cancellation.
        registrations.findByIdForUpdate(registrationId).orElseThrow(CheckInService::invalidTicket);
        Ticket ticket = tickets.findByRegistrationId(registrationId).orElseThrow(CheckInService::invalidTicket);
        requireEvent(ticket, eventId);
        CheckIn existing = checkIns.findByTicketId(ticket.getId()).orElse(null);
        if (existing != null) {
            throw new CheckInException(HttpStatus.CONFLICT, "ALREADY_CHECKED_IN",
                "Ticket has already been checked in", CheckInResponse.Attendance.from(existing));
        }
        requireEligible(ticket);
        // Every confirmation locks the same registration until commit; the unique ticket
        // constraint is an additional database guard, even for writes outside this service.
        CheckIn attendance = checkIns.saveAndFlush(new CheckIn(ticket, operator, request.method()));
        return CheckInResponse.from(ticket, attendance);
    }

    @Transactional(readOnly = true)
    public CheckInPage list(Long eventId, int page, int size, String search) {
        authorize(eventId);
        if (page < 0 || size < 1 || size > 100 || (search != null && search.trim().length() > 100)
                || (long) page * size > Integer.MAX_VALUE) {
            throw invalidRequest();
        }
        String term = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        // Escape LIKE metacharacters so user input is a literal substring, never a wildcard.
        String pattern = "%" + term.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        Specification<CheckIn> filter = (root, query, cb) -> {
            var registration = root.join("ticket").join("registration");
            var eventMatch = cb.equal(registration.get("event").get("id"), eventId);
            if (term.isEmpty()) return eventMatch;
            var participant = registration.join("user");
            var first = cb.lower(participant.<String>get("firstName"));
            var last = cb.lower(participant.<String>get("lastName"));
            return cb.and(eventMatch, cb.or(cb.like(first, pattern, '!'), cb.like(last, pattern, '!'),
                cb.like(cb.concat(cb.concat(first, " "), last), pattern, '!'),
                cb.like(cb.lower(participant.get("email")), pattern, '!')));
        };
        var result = checkIns.findAll(filter, PageRequest.of(page, size,
            Sort.by(Sort.Direction.DESC, "checkedInAt", "id")));
        return new CheckInPage(result.stream().map(c -> CheckInResponse.from(c.getTicket(), c)).toList(),
            page, size, result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public CheckInStats stats(Long eventId) {
        authorize(eventId);
        var counts = checkIns.counts(eventId, RegistrationStatus.CONFIRMED, Event.EventStatus.CANCELLED);
        long eligible = counts.getEligible();
        long checkedIn = counts.getCheckedIn();
        long eligibleCheckedIn = counts.getEligibleCheckedIn();
        BigDecimal percentage = eligible == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(eligibleCheckedIn)
            .multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(eligible), 2, RoundingMode.HALF_UP);
        return new CheckInStats(eventId, eligible, checkedIn, eligibleCheckedIn,
            eligible - eligibleCheckedIn, percentage);
    }

    private User authorize(Long eventId) {
        if (eventId == null || eventId <= 0) throw invalidRequest();
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) throw forbidden();
        Event event = events.findById(eventId).orElseThrow(() ->
            new CheckInException(HttpStatus.NOT_FOUND, "EVENT_NOT_FOUND", "Event not found"));
        User user = users.findByEmailIgnoreCase(authentication.getName()).orElseThrow(CheckInService::forbidden);
        if (!user.isActive()) throw forbidden();
        boolean organizerRole = authentication.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ORGANIZER"));
        boolean adminRole = authentication.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        boolean managerRole = authentication.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_MANAGER"));
        boolean assigned = organizerRole && user instanceof Organizer && event.getOrganizers().stream()
            .anyMatch(o -> o.getId().equals(user.getId()));
        boolean companyAdmin = adminRole && user instanceof Admin admin && admin.getCompany() != null
            && admin.getCompany().getId().equals(event.getCompany().getId());
        // A manager operates on the events they manage, like the event's organizer.
        boolean manages = managerRole && user instanceof Manager && event.getManager() != null
            && event.getManager().getId().equals(user.getId());
        if (!assigned && !companyAdmin && !manages) throw forbidden();
        return user;
    }

    private Ticket resolveTicket(CheckInRequest request) {
        return tickets.findByRegistrationId(registrationId(request)).orElseThrow(CheckInService::invalidTicket);
    }

    private Long registrationId(CheckInRequest request) {
        return tickets.findRegistrationIdByQrToken(request.ticketCode()).orElseThrow(CheckInService::invalidTicket);
    }

    private void requireEvent(Ticket ticket, Long eventId) {
        if (!ticket.getRegistration().getEvent().getId().equals(eventId)) {
            throw new CheckInException(HttpStatus.CONFLICT, "WRONG_EVENT", "Ticket belongs to a different event");
        }
    }

    private void requireEligible(Ticket ticket) {
        var registration = ticket.getRegistration();
        if (registration.getStatus() == RegistrationStatus.CANCELLED
                || registration.getEvent().getStatus() == Event.EventStatus.CANCELLED) {
            throw new CheckInException(HttpStatus.CONFLICT, "TICKET_REVOKED", "Ticket is no longer eligible");
        }
        if (registration.getStatus() != RegistrationStatus.CONFIRMED) {
            throw new CheckInException(HttpStatus.CONFLICT, "REGISTRATION_NOT_APPROVED", "Registration is not approved");
        }
    }

    private void validate(CheckInRequest request) {
        if (request == null || request.method() == null || request.ticketCode() == null
                || !request.ticketCode().matches("[A-Za-z0-9_-]{43}")) throw invalidRequest();
    }

    private static CheckInException invalidRequest() {
        return new CheckInException(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", "Invalid check-in request");
    }
    private static CheckInException invalidTicket() {
        return new CheckInException(HttpStatus.NOT_FOUND, "INVALID_TICKET", "Ticket not found");
    }
    private static CheckInException forbidden() {
        return new CheckInException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You cannot manage this event");
    }
}
