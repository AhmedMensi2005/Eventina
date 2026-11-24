
package com.example.backend.registration;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

@Service
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public RegistrationService(
            RegistrationRepository registrationRepository,
            EventRepository eventRepository,
            UserRepository userRepository) {
        this.registrationRepository = registrationRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EventRegistration register(Long eventId, Long userId) {

        if (registrationRepository.existsByEventIdAndUserId(eventId, userId)) {
            throw new IllegalStateException(
                "You are already registered for this event."
            );
        }

        Event event = eventRepository.findById(eventId)
            .orElseThrow(() -> new IllegalArgumentException("Event not found."));

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found."));

        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(user);

        if (event.getPrivacy() == Event.Privacy.PUBLIC) {
            registration.setStatus(
                EventRegistration.RegistrationStatus.CONFIRMED
            );
        }

        return registrationRepository.save(registration);
    }

    @Transactional(readOnly = true)
    public List<RegistrationResponse> getRegistrationsByEvent(Long eventId) {

        if (!eventRepository.existsById(eventId)) {
            throw new IllegalArgumentException("Event not found.");
        }

        return registrationRepository.findByEventId(eventId)
            .stream()
            .map(registration -> new RegistrationResponse(
                registration.getId(),
                registration.getUser().getFirstName(),
                registration.getUser().getLastName(),
                registration.getUser().getEmail(),
                registration.getStatus().name(),
                registration.getRegisteredAt()
            ))
            .toList();
    }

    @Transactional
    public EventRegistration updateRegistrationStatus(
            Long registrationId,
            EventRegistration.RegistrationStatus status) {

        EventRegistration registration =
            registrationRepository.findById(registrationId)
                .orElseThrow(() ->
                    new IllegalArgumentException("Registration not found."));

        if (status != EventRegistration.RegistrationStatus.CONFIRMED &&
            status != EventRegistration.RegistrationStatus.CANCELLED) {
            throw new IllegalArgumentException(
                "Only CONFIRMED or CANCELLED status is allowed."
            );
        }

        registration.setStatus(status);

        return registrationRepository.save(registration);
    }
}
