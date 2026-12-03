
package com.example.backend.registration;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface RegistrationRepository
        extends JpaRepository<EventRegistration, Long> {

    Optional<EventRegistration> findByEventIdAndUserId(
        Long eventId,
        Long userId
    );

    boolean existsByEventIdAndUserId(Long eventId, Long userId);

    List<EventRegistration> findByEventId(Long eventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM EventRegistration r WHERE r.id = :id")
    Optional<EventRegistration> findByIdForUpdate(@Param("id") Long id);
}
