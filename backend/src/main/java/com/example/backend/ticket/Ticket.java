package com.example.backend.ticket;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import com.example.backend.registration.EventRegistration;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "tickets", uniqueConstraints = {
    @UniqueConstraint(name = "uk_ticket_registration", columnNames = "registration_id"),
    @UniqueConstraint(name = "uk_ticket_access_token", columnNames = "access_token"),
    @UniqueConstraint(name = "uk_ticket_qr_token", columnNames = "qr_token")
})
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "registration_id", nullable = false, updatable = false)
    private EventRegistration registration;

    @Column(name = "access_token", nullable = false, updatable = false, length = 43)
    private String accessToken;

    @Column(name = "qr_token", nullable = false, updatable = false, length = 43)
    private String qrToken;

    @Column(name = "issued_at", nullable = false, updatable = false)
    private Instant issuedAt;

    protected Ticket() {
    }

    public Ticket(EventRegistration registration, String accessToken, String qrToken) {
        this.registration = registration;
        this.accessToken = accessToken;
        this.qrToken = qrToken;
        // Match PostgreSQL timestamp precision before returning the first response.
        this.issuedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
    }

    public Long getId() {
        return id;
    }

    public EventRegistration getRegistration() {
        return registration;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public String getQrToken() {
        return qrToken;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }
}
