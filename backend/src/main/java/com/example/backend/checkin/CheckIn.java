package com.example.backend.checkin;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import com.example.backend.ticket.Ticket;
import com.example.backend.user.User;

import jakarta.persistence.*;

/** Immutable attendance history. The ticket determines its registration and event. */
@Entity
@Table(name = "check_ins", uniqueConstraints =
    @UniqueConstraint(name = "uk_check_in_ticket", columnNames = "ticket_id"))
public class CheckIn {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id", nullable = false, updatable = false)
    private Ticket ticket;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "performed_by_id", nullable = false, updatable = false)
    private User performedBy;

    @Column(name = "checked_in_at", nullable = false, updatable = false)
    private Instant checkedInAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private CheckInMethod method;

    protected CheckIn() { }

    public CheckIn(Ticket ticket, User performedBy, CheckInMethod method) {
        this.ticket = ticket;
        this.performedBy = performedBy;
        this.method = method;
        this.checkedInAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
    }

    public Long getId() { return id; }
    public Ticket getTicket() { return ticket; }
    public User getPerformedBy() { return performedBy; }
    public Instant getCheckedInAt() { return checkedInAt; }
    public CheckInMethod getMethod() { return method; }
}
