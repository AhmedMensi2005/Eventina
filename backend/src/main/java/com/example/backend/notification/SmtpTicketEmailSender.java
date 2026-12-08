package com.example.backend.notification;

import org.springframework.stereotype.Component;

import com.example.backend.ticket.TicketIssuedEvent;

/**
 * Sends the acceptance email through the shared Eventina SMTP account.
 *
 * <p>Delivery is synchronous inside the approval transaction, exactly like
 * invitations. If SMTP fails, the exception propagates and the approval,
 * ticket and email attempt are rolled back together.</p>
 */
@Component
class SmtpTicketEmailSender implements TicketEmailSender {

    private final SmtpEmailSender sender;
    private final TicketEmailTemplate template;

    SmtpTicketEmailSender(SmtpEmailSender sender, TicketEmailTemplate template) {
        this.sender = sender;
        this.template = template;
    }

    @Override
    public void send(TicketIssuedEvent event) {
        EmailContent content = template.render(event);
        sender.send(event.recipientEmail(), "Your Eventina registration is approved", content);
    }
}
