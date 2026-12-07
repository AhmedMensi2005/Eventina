package com.example.backend.notification;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class AcceptanceEmailWorker {
    private static final Logger log = LoggerFactory.getLogger(AcceptanceEmailWorker.class);
    private final AcceptanceEmailRepository repository;
    private final AcceptanceEmailDispatcher dispatcher;
    private final AcceptanceEmailProperties properties;

    AcceptanceEmailWorker(AcceptanceEmailRepository repository, AcceptanceEmailDispatcher dispatcher,
            AcceptanceEmailProperties properties) {
        this.repository = repository;
        this.dispatcher = dispatcher;
        this.properties = properties;
    }

    @Scheduled(fixedDelayString = "${eventina.email.poll-interval:PT30S}", initialDelayString = "${eventina.email.poll-interval:PT30S}")
    public void dispatchDueEmails() {
        if (!properties.enabled()) {
            return;
        }
        try {
            for (Long ticketId : repository.findDueIds(Instant.now(), PageRequest.of(0, properties.batchSize()))) {
                try {
                    dispatcher.deliver(ticketId);
                } catch (RuntimeException exception) {
                    // A lock/database failure must not stop the rest of the batch or leak SQL parameters.
                    log.warn("Acceptance email processing could not complete for ticket id {}", ticketId);
                }
            }
        } catch (RuntimeException exception) {
            log.warn("Acceptance email queue is temporarily unavailable; polling will retry");
        }
    }
}
