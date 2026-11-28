package com.example.backend.notification;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.backend.ticket.TicketIssuedEvent;

@Component
class TicketIssuedEmailListener {
    private final AcceptanceEmailService service;

    TicketIssuedEmailListener(AcceptanceEmailService service) { this.service = service; }

    // Persist the outbox before commit so a process crash cannot lose the notification.
    // SMTP is exclusively called by the worker after this row becomes committed/visible.
    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void onTicketIssued(TicketIssuedEvent event) {
        service.queueAcceptance(event);
    }
}
