package com.example.backend.notification;

import java.time.Instant;
import java.time.LocalDateTime;

import com.example.backend.ticket.TicketIssuedEvent;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(name = "acceptance_email_deliveries", indexes = {
    @Index(name = "idx_acceptance_email_due", columnList = "next_attempt_at,ticket_id")
})
class AcceptanceEmailDelivery {
    enum Status { PENDING, FAILED, SENT }

    // One acceptance delivery for the entire lifetime of a ticket.
    @Id
    @Column(name = "ticket_id")
    private Long ticketId;
    @Column(name = "recipient_email", nullable = false, length = 320)
    private String recipientEmail;
    @Column(name = "participant_name", nullable = false, length = 255)
    private String participantName;
    @Column(name = "event_title", nullable = false, length = 255)
    private String eventTitle;
    @Column(name = "event_date", nullable = false)
    private LocalDateTime eventDate;
    @Column(nullable = false, length = 1000)
    private String location;
    @Column(name = "access_token", nullable = false, length = 255)
    private String accessToken;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;
    @Column(nullable = false)
    private int attempts;
    @Column(name = "next_attempt_at")
    private Instant nextAttemptAt;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "sent_at")
    private Instant sentAt;

    protected AcceptanceEmailDelivery() { }

    AcceptanceEmailDelivery(TicketIssuedEvent event, Instant now) {
        ticketId = event.ticketId();
        recipientEmail = event.recipientEmail();
        participantName = event.participantName();
        eventTitle = event.eventTitle();
        eventDate = event.eventDate();
        location = event.location();
        accessToken = event.accessToken();
        status = Status.PENDING;
        nextAttemptAt = now;
        createdAt = now;
    }

    boolean isDue(Instant now) {
        return status != Status.SENT && nextAttemptAt != null && !nextAttemptAt.isAfter(now);
    }

    void startAttempt() { attempts++; }

    void markSent(Instant now) {
        status = Status.SENT;
        sentAt = now;
        nextAttemptAt = null;
    }

    void markFailed(Instant nextAttempt) {
        status = Status.FAILED;
        nextAttemptAt = nextAttempt;
    }

    void retry(Instant now) {
        attempts = 0;
        status = Status.PENDING;
        nextAttemptAt = now;
    }

    Long getTicketId() { return ticketId; }
    String getRecipientEmail() { return recipientEmail; }
    String getParticipantName() { return participantName; }
    String getEventTitle() { return eventTitle; }
    LocalDateTime getEventDate() { return eventDate; }
    String getLocation() { return location; }
    String getAccessToken() { return accessToken; }
    Status getStatus() { return status; }
    int getAttempts() { return attempts; }
    Instant getNextAttemptAt() { return nextAttemptAt; }
    Instant getSentAt() { return sentAt; }
}
