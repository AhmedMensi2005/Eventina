package com.example.backend.ticket;

import java.time.Instant;
import java.time.LocalDateTime;

import com.example.backend.event.Event;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.user.User;

public record TicketResponse(
    Long id,
    Long registrationId,
    RegistrationStatus registrationStatus,
    String accessToken,
    String ticketPath,
    String qrToken,
    Instant issuedAt,
    ParticipantDetails participant,
    EventDetails event
) {
    public record ParticipantDetails(Long id, String firstName, String lastName, String email) {
    }

    public record EventDetails(
        Long id, String title, String location, LocalDateTime startsAt, LocalDateTime endsAt
    ) {
    }

    static TicketResponse from(Ticket ticket) {
        EventRegistration registration = ticket.getRegistration();
        User participant = registration.getUser();
        Event event = registration.getEvent();
        return new TicketResponse(
            ticket.getId(), registration.getId(), registration.getStatus(),
            ticket.getAccessToken(), "/api/tickets/" + ticket.getAccessToken(),
            ticket.getQrToken(), ticket.getIssuedAt(),
            new ParticipantDetails(participant.getId(), participant.getFirstName(),
                participant.getLastName(), participant.getEmail()),
            new EventDetails(event.getId(), event.getTitle(), event.getLocation(),
                event.getStartsAt(), event.getEndsAt())
        );
    }
}
