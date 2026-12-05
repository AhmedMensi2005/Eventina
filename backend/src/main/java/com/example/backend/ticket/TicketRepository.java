package com.example.backend.ticket;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    Optional<Ticket> findByRegistrationId(Long registrationId);

    Optional<Ticket> findByAccessToken(String accessToken);

    @Query("select t.registration.id from Ticket t where t.qrToken = :qrToken")
    Optional<Long> findRegistrationIdByQrToken(String qrToken);
}
