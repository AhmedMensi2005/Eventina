package com.example.backend.ticket;

import java.time.LocalDateTime;

/** Published only for a newly saved ticket, within its issuance transaction. */
public record TicketIssuedEvent(
    Long ticketId,
    String recipientEmail,
    String participantName,
    String eventTitle,
    LocalDateTime eventDate,
    String location,
    String accessToken
) {
    // Records normally print every field, including the private ticket link and recipient.
    @Override
    public String toString() {
        return "TicketIssuedEvent[ticketId=" + ticketId + "]";
    }
}
