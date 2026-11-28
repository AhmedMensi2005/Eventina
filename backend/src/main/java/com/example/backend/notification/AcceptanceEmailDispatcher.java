package com.example.backend.notification;

import java.time.Duration;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
class AcceptanceEmailDispatcher {
    private static final Logger log = LoggerFactory.getLogger(AcceptanceEmailDispatcher.class);
    private final AcceptanceEmailRepository repository;
    private final AcceptanceEmailSender sender;
    private final AcceptanceEmailProperties properties;

    AcceptanceEmailDispatcher(AcceptanceEmailRepository repository, AcceptanceEmailSender sender,
            AcceptanceEmailProperties properties) {
        this.repository = repository;
        this.sender = sender;
        this.properties = properties;
    }

    // Separate bean/proxy guarantees each delivery uses its own transaction.
    // Hold the row lock through SMTP and status persistence to serialize multiple workers.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void deliver(Long ticketId) {
        if (!properties.enabled()) {
            return;
        }
        repository.findForUpdate(ticketId).filter(delivery -> delivery.isDue(Instant.now())).ifPresent(delivery -> {
            delivery.startAttempt();
            try {
                sender.send(delivery);
                delivery.markSent(Instant.now());
            } catch (RuntimeException exception) {
                Instant nextAttempt = null;
                if (delivery.getAttempts() < properties.maxAttempts()) {
                    long multiplier = 1L << Math.min(delivery.getAttempts() - 1, 16);
                    Duration delay = properties.initialRetryDelay().multipliedBy(multiplier);
                    nextAttempt = Instant.now().plus(delay.compareTo(Duration.ofDays(1)) > 0 ? Duration.ofDays(1) : delay);
                }
                delivery.markFailed(nextAttempt);
                // SMTP exception messages/stacks may contain recipient addresses and ticket links.
                log.warn("Acceptance email delivery failed for ticket id {}; attempt {} of {}",
                        ticketId, delivery.getAttempts(), properties.maxAttempts());
            }
        });
    }
}
