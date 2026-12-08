package com.example.backend.invitation;

import java.time.Instant;

import com.example.backend.company.Company;
import com.example.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "invitations")
public class Invitation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String token;

    // The inactive placeholder account created when the invitation is sent.
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, length = 254)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StaffRole role;

    // A company can have many pending invitations; only the invited user is unique.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    // Stored as text so deleting the inviter never breaks the invitation.
    @Column(name = "invited_by_name", nullable = false, length = 200)
    private String invitedByName;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    protected Invitation() {
    }

    public Invitation(
            User user,
            String email,
            StaffRole role,
            Company company,
            String invitedByName,
            String token,
            Instant createdAt,
            Instant expiresAt) {
        this.user = user;
        this.email = email;
        this.role = role;
        this.company = company;
        this.invitedByName = invitedByName;
        this.token = token;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public Long getId() {
        return id;
    }

    public String getToken() {
        return token;
    }

    public User getUser() {
        return user;
    }

    public String getEmail() {
        return email;
    }

    public StaffRole getRole() {
        return role;
    }

    public Company getCompany() {
        return company;
    }

    public String getInvitedByName() {
        return invitedByName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getAcceptedAt() {
        return acceptedAt;
    }

    public boolean isAccepted() {
        return acceptedAt != null;
    }

    public boolean isExpired(Instant now) {
        return expiresAt.isBefore(now);
    }

    public void accept(Instant now) {
        this.acceptedAt = now;
    }

    public void refresh(String token, String invitedByName, Instant createdAt, Instant expiresAt) {
        this.token = token;
        this.invitedByName = invitedByName;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
        this.acceptedAt = null;
    }
}
