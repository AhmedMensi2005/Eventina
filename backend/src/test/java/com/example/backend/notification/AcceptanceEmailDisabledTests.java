package com.example.backend.notification;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

import java.net.URI;
import java.time.Duration;

import org.junit.jupiter.api.Test;

class AcceptanceEmailDisabledTests {
    @Test
    void disabledDeliveryNeverReadsQueueOrCallsSmtpEvenWhenInvokedDirectly() {
        var repository = mock(AcceptanceEmailRepository.class);
        var sender = mock(AcceptanceEmailSender.class);
        var properties = new AcceptanceEmailProperties(false, "tickets@eventina.test",
                URI.create("https://eventina.test"), "/tickets", 5, Duration.ofMinutes(1), 20);
        var dispatcher = new AcceptanceEmailDispatcher(repository, sender, properties);
        var worker = new AcceptanceEmailWorker(repository, dispatcher, properties);
        worker.dispatchDueEmails();
        dispatcher.deliver(1L);
        verifyNoInteractions(repository, sender);
    }
}
