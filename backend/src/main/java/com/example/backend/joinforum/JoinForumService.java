package com.example.backend.joinforum;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;

@Service
public class JoinForumService {

    private final JoinForumRepository repo;
private final EventRepository eventRepository;

public JoinForumService(
        JoinForumRepository repo,
        EventRepository eventRepository
) {
    this.repo = repo;
    this.eventRepository = eventRepository;
}

    public List<JoinForum> findAll() {
        return repo.findAll();
    }

    public JoinForum findById(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Join forum not found"
                ));
    }

    public JoinForum findByEventId(Long eventId) {
        return repo.findByEvent_Id(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Join forum not found for event ID: " + eventId
                ));
    }

    public JoinForum create(JoinForum joinForum) {

    if (joinForum.getEvent() == null || joinForum.getEvent().getId() == null) {
        throw new RuntimeException("Event ID is required");
    }

    Long eventId = joinForum.getEvent().getId();

    Event event = eventRepository.findById(eventId)
            .orElseThrow(() -> new RuntimeException(
                    "Event not found with ID: " + eventId
            ));

    if (repo.findByEvent_Id(eventId).isPresent()) {
        throw new RuntimeException(
                "A JoinForum already exists for event ID: " + eventId
        );
    }

    joinForum.setEvent(event);

    return repo.save(joinForum);
}

    public JoinForum update(Long id, JoinForum updatedForum) {
        JoinForum existingForum = findById(id);
        existingForum.setTitle(updatedForum.getTitle());
        return repo.save(existingForum);
    }

    public void delete(Long id) {
        JoinForum forum = findById(id);
        repo.delete(forum);
    }
}