package com.example.backend.notification;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.backend.ticket.TicketIssuedEvent;

@Component
class TicketIssuedEmailListener {
    private final TicketEmailSender sender;

    TicketIssuedEmailListener(TicketEmailSender sender) {
        this.sender = sender;
    }

    // Sending inside the approval transaction keeps the ticket and its email
    // consistent: an SMTP failure rolls both back, just like invitations.
    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void onTicketIssued(TicketIssuedEvent event) {
        requireCompleteDetails(event);
        sender.send(event);
    }

    private static void requireCompleteDetails(TicketIssuedEvent event) {
        if (event == null || event.ticketId() == null || event.ticketId() <= 0
                || blank(event.recipientEmail()) || blank(event.participantName())
                || blank(event.eventTitle()) || event.eventDate() == null
                || blank(event.location()) || blank(event.accessToken())) {
            throw new IllegalArgumentException(
                    "Ticket email requires a saved ticket and complete participant/event details");
        }
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
