package com.example.backend.checkin;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface CheckInRepository extends JpaRepository<CheckIn, Long>, JpaSpecificationExecutor<CheckIn> {
    Optional<CheckIn> findByTicketId(Long ticketId);

    interface Counts {
        Long getEligible();
        Long getCheckedIn();
        Long getEligibleCheckedIn();
    }

    // One statement gives all three counts from the same database snapshot.
    @Query("""
        select coalesce(sum(case when r.status = :approved
                    and e.status <> :cancelled then 1 else 0 end), 0) as eligible,
               count(c.id) as checkedIn,
               coalesce(sum(case when r.status = :approved
                    and e.status <> :cancelled and c.id is not null
                    then 1 else 0 end), 0) as eligibleCheckedIn
        from Ticket t join t.registration r join r.event e
        left join CheckIn c on c.ticket = t
        where e.id = :eventId
        """)
    Counts counts(Long eventId,
        com.example.backend.registration.EventRegistration.RegistrationStatus approved,
        com.example.backend.event.Event.EventStatus cancelled);
}
