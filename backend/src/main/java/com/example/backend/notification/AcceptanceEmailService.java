package com.example.backend.notification;

import java.time.Instant;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.ticket.TicketIssuedEvent;

@Service
public class AcceptanceEmailService {
    private final AcceptanceEmailRepository repository;

    public AcceptanceEmailService(AcceptanceEmailRepository repository) {
        this.repository = repository;
    }

    /** Must join the transaction that saved the new ticket, never a separate transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void queueAcceptance(TicketIssuedEvent event) {
        if (event.ticketId() == null || event.ticketId() <= 0 || blank(event.recipientEmail())
                || blank(event.participantName()) || blank(event.eventTitle())
                || event.eventDate() == null || blank(event.location()) || blank(event.accessToken())) {
            throw new IllegalArgumentException("Acceptance email requires a saved ticket and complete participant/event details");
        }
        if (!repository.existsById(event.ticketId())) {
            repository.saveAndFlush(new AcceptanceEmailDelivery(event, Instant.now()));
        }
    }

    /** Internal operations hook; expose only through an authorized administrative workflow. */
    @Transactional
    public boolean retryFailedDelivery(Long ticketId) {
        return repository.findForUpdate(ticketId).map(delivery -> {
            if (delivery.getStatus() != AcceptanceEmailDelivery.Status.FAILED) {
                return false;
            }
            delivery.retry(Instant.now());
            return true;
        }).orElse(false);
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
