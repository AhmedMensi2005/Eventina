package com.example.backend.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import java.time.LocalDateTime;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import com.example.backend.ticket.TicketIssuedEvent;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mail.MailSendException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@SpringBootTest(properties = "eventina.email.enabled=true")
class AcceptanceEmailIntegrationTests {
    @Autowired AcceptanceEmailService service;
    @Autowired AcceptanceEmailRepository repository;
    @Autowired AcceptanceEmailDispatcher dispatcher;
    @Autowired AcceptanceEmailWorker worker;
    @Autowired ApplicationEventPublisher publisher;
    @Autowired PlatformTransactionManager transactionManager;
    @MockitoBean AcceptanceEmailSender sender;

    @BeforeEach
    void resetQueue() {
        reset(sender);
        repository.deleteAll();
    }

    @Test
    void eventCreatesOutboxOnlyAtCommitAndSenderSeesCommittedData() {
        TransactionTemplate transaction = transaction();
        transaction.executeWithoutResult(status -> {
            publisher.publishEvent(event(101L));
            assertThat(repository.count()).isZero();
            worker.dispatchDueEmails();
            verifyNoInteractions(sender);
        });

        assertThat(repository.count()).isEqualTo(1);
        worker.dispatchDueEmails();
        verify(sender).send(any());
        AcceptanceEmailDelivery delivery = repository.findById(101L).orElseThrow();
        assertThat(delivery.getStatus()).isEqualTo(AcceptanceEmailDelivery.Status.SENT);
        assertThat(delivery.getSentAt()).isNotNull();
    }

    @Test
    void rollbackNeverQueuesOrSendsAnAcceptance() {
        transaction().executeWithoutResult(status -> {
            publisher.publishEvent(event(102L));
            status.setRollbackOnly();
        });
        worker.dispatchDueEmails();
        assertThat(repository.count()).isZero();
        verifyNoInteractions(sender);
    }

    @Test
    void failureAfterOutboxInsertBeforeCommitRollsBackAndNeverSends() {
        assertThatThrownBy(() -> transaction().executeWithoutResult(status -> {
            publisher.publishEvent(event(111L));
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void beforeCommit(boolean readOnly) {
                    assertThat(repository.count()).isEqualTo(1);
                    throw new IllegalStateException("Simulated database commit failure");
                }
            });
        })).isInstanceOf(IllegalStateException.class);
        worker.dispatchDueEmails();
        assertThat(repository.count()).isZero();
        verifyNoInteractions(sender);
    }

    @Test
    void directlyQueuedRowsAlsoRollBackWithTicketTransaction() {
        transaction().executeWithoutResult(status -> {
            service.queueAcceptance(event(103L));
            status.setRollbackOnly();
        });
        worker.dispatchDueEmails();
        assertThat(repository.count()).isZero();
        verifyNoInteractions(sender);
    }

    @Test
    void separateWorkerCannotSeeFlushedButUncommittedOutbox() {
        try (var executor = Executors.newSingleThreadExecutor()) {
            transaction().executeWithoutResult(status -> {
                service.queueAcceptance(event(110L));
                try {
                    executor.submit(worker::dispatchDueEmails).get(5, TimeUnit.SECONDS);
                } catch (Exception exception) {
                    throw new AssertionError(exception);
                }
                verifyNoInteractions(sender);
                status.setRollbackOnly();
            });
        }
        assertThat(repository.count()).isZero();
    }

    @Test
    void queueingRequiresAnExistingTransaction() {
        assertThatThrownBy(() -> service.queueAcceptance(event(104L)))
                .isInstanceOf(org.springframework.transaction.IllegalTransactionStateException.class);
    }

    @Test
    void duplicateEventsAndRepeatedPollingSendOnceIncludingAfterDelivery() {
        transaction().executeWithoutResult(status -> {
            publisher.publishEvent(event(105L));
            publisher.publishEvent(event(105L));
        });
        worker.dispatchDueEmails();
        transaction().executeWithoutResult(status -> publisher.publishEvent(event(105L)));
        worker.dispatchDueEmails();
        assertThat(repository.count()).isEqualTo(1);
        verify(sender, times(1)).send(any());
        assertThat(service.retryFailedDelivery(105L)).isFalse();
    }

    @Test
    void failedDeliveryBacksOffThenStopsAndCanBeManuallyRetried() {
        queue(106L);
        doThrow(new MailSendException("SMTP unavailable")).when(sender).send(any());
        worker.dispatchDueEmails();
        AcceptanceEmailDelivery failure = repository.findById(106L).orElseThrow();
        assertThat(failure.getStatus()).isEqualTo(AcceptanceEmailDelivery.Status.FAILED);
        assertThat(failure.getAttempts()).isEqualTo(1);
        assertThat(failure.getNextAttemptAt()).isNotNull();
        worker.dispatchDueEmails();
        verify(sender, times(1)).send(any());

        // Advance the persisted due date without sleeping; exercise the automatic retry path.
        makeDue(106L);
        worker.dispatchDueEmails();
        failure = repository.findById(106L).orElseThrow();
        assertThat(failure.getAttempts()).isEqualTo(2);
        assertThat(failure.getNextAttemptAt()).isNull();
        worker.dispatchDueEmails();
        verify(sender, times(2)).send(any());

        assertThat(service.retryFailedDelivery(106L)).isTrue();
        doNothing().when(sender).send(any());
        worker.dispatchDueEmails();
        assertThat(repository.findById(106L).orElseThrow().getStatus())
                .isEqualTo(AcceptanceEmailDelivery.Status.SENT);
        verify(sender, times(3)).send(any());
    }

    @Test
    void failingDeliveryDoesNotBlockOtherTickets() {
        queue(107L);
        queue(108L);
        doAnswer(invocation -> {
            AcceptanceEmailDelivery delivery = invocation.getArgument(0);
            if (delivery.getTicketId().equals(107L)) {
                throw new MailSendException("SMTP unavailable");
            }
            return null;
        }).when(sender).send(any());
        worker.dispatchDueEmails();
        assertThat(repository.findById(107L).orElseThrow().getStatus())
                .isEqualTo(AcceptanceEmailDelivery.Status.FAILED);
        assertThat(repository.findById(108L).orElseThrow().getStatus())
                .isEqualTo(AcceptanceEmailDelivery.Status.SENT);
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void failureLogsExcludeSmtpExceptionContentAndPrivateTicketData(CapturedOutput output) {
        queue(112L);
        doThrow(new MailSendException("participant@example.test private-ticket-token smtp-secret-value"))
                .when(sender).send(any());
        worker.dispatchDueEmails();
        assertThat(output.getAll()).contains("Acceptance email delivery failed for ticket id 112")
                .doesNotContain("participant@example.test", "private-ticket-token", "smtp-secret-value");
    }

    @Test
    void concurrentWorkersSerializeDeliveryForTheSameTicket() throws Exception {
        queue(109L);
        CountDownLatch insideSender = new CountDownLatch(1);
        CountDownLatch finishSend = new CountDownLatch(1);
        CountDownLatch secondStarted = new CountDownLatch(1);
        AtomicInteger calls = new AtomicInteger();
        doAnswer(invocation -> {
            calls.incrementAndGet();
            insideSender.countDown();
            assertThat(finishSend.await(5, TimeUnit.SECONDS)).isTrue();
            return null;
        }).when(sender).send(any());
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> dispatcher.deliver(109L));
            assertThat(insideSender.await(5, TimeUnit.SECONDS)).isTrue();
            var second = executor.submit(() -> {
                secondStarted.countDown();
                dispatcher.deliver(109L);
            });
            try {
                assertThat(secondStarted.await(5, TimeUnit.SECONDS)).isTrue();
            } finally {
                finishSend.countDown();
            }
            first.get(10, TimeUnit.SECONDS);
            second.get(10, TimeUnit.SECONDS);
        }
        assertThat(calls).hasValue(1);
    }

    private void makeDue(Long ticketId) {
        transaction().executeWithoutResult(status -> repository.findForUpdate(ticketId)
                .orElseThrow().markFailed(java.time.Instant.now().minusSeconds(1)));
    }

    private void queue(Long ticketId) {
        transaction().executeWithoutResult(status -> publisher.publishEvent(event(ticketId)));
    }

    private TransactionTemplate transaction() {
        TransactionTemplate template = new TransactionTemplate(transactionManager);
        template.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return template;
    }

    static TicketIssuedEvent event(Long ticketId) {
        return new TicketIssuedEvent(ticketId, "participant@example.test", "Amira Ben Ali", "Eventina Summit",
                LocalDateTime.of(2026, 12, 15, 9, 30), "Tunis Convention Centre", "private-ticket-token");
    }
}
