
package com.example.backend.registration;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RegistrationRepository
        extends JpaRepository<EventRegistration, Long> {

    Optional<EventRegistration> findByEventIdAndUserId(
        Long eventId,
        Long userId
    );

    boolean existsByEventIdAndUserId(Long eventId, Long userId);

    List<EventRegistration> findByEventId(Long eventId);
}
