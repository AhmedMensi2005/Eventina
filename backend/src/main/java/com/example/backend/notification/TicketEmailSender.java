package com.example.backend.notification;

import com.example.backend.ticket.TicketIssuedEvent;

/**
 * Sends the acceptance email for a newly issued ticket.
 *
 * <p>Kept as an interface so tests can replace it with a mock and so the
 * ticket workflow never talks to SMTP directly.</p>
 */
public interface TicketEmailSender {
    void send(TicketIssuedEvent event);
}
