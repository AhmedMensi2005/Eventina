package com.example.backend.event;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {
    List<Event> findAllByStatusAndPrivacyOrderByStartsAtAsc(
            Event.EventStatus status,
            Event.Privacy privacy);
    Optional<Event> findFirstByTitle(String title);

    List<Event> findByCompanyId(Long companyId);

    List<Event> findByCompanyIdAndManagerId(Long companyId, Long managerId);

    List<Event> findByCompanyIdAndOrganizersId(Long companyId, Long organizerId);
}
