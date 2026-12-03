package com.example.backend.event;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {
    List<Event> findAllByStatusAndPrivacyOrderByStartsAtAsc(
            Event.EventStatus status,
            Event.Privacy privacy);

    Optional<Event> findByTitle(String title);
}
