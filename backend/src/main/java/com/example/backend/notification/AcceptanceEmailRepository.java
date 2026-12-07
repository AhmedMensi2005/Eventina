package com.example.backend.notification;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

interface AcceptanceEmailRepository extends JpaRepository<AcceptanceEmailDelivery, Long> {
    @Query("select d.ticketId from AcceptanceEmailDelivery d where d.nextAttemptAt <= :now order by d.nextAttemptAt, d.ticketId")
    List<Long> findDueIds(@Param("now") Instant now, Pageable page);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from AcceptanceEmailDelivery d where d.ticketId = :ticketId")
    Optional<AcceptanceEmailDelivery> findForUpdate(@Param("ticketId") Long ticketId);
}
