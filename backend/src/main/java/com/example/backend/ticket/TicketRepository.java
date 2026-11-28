package com.example.backend.ticket;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    Optional<Ticket> findByRegistrationId(Long registrationId);

    Optional<Ticket> findByAccessToken(String accessToken);
}
