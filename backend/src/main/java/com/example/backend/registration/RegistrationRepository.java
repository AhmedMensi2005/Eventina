
package com.example.backend.registration;

import java.time.LocalDateTime;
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

    List<EventRegistration> findByUserEmailIgnoreCaseOrderByRegisteredAtDesc(String email);

    /** The figures of one registration, without any participant data. */
    interface RegistrationFigure {
        Long getEventId();
        EventRegistration.RegistrationStatus getStatus();
        LocalDateTime getRegisteredAt();
        LocalDateTime getCheckedInAt();
    }

    @Query("SELECT r.event.id AS eventId, r.status AS status, r.registeredAt AS registeredAt, "
            + "r.checkedInAt AS checkedInAt FROM EventRegistration r WHERE r.event.company.id = :companyId")
    List<RegistrationFigure> findFiguresByCompanyId(@Param("companyId") Long companyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM EventRegistration r WHERE r.id = :id")
    Optional<EventRegistration> findByIdForUpdate(@Param("id") Long id);
}
