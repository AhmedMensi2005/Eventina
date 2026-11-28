package com.example.backend.ticket;

import java.time.LocalDateTime;

/** Publish inside the ticket transaction, only after a new ticket has been saved. */
public record TicketIssuedEvent(
        Long ticketId,
        String recipientEmail,
        String participantName,
        String eventTitle,
        LocalDateTime eventDate,
        String location,
        String accessToken) {

    // Records normally print every field, including the private ticket link and recipient.
    @Override
    public String toString() {
        return "TicketIssuedEvent[ticketId=" + ticketId + "]";
    }
}
