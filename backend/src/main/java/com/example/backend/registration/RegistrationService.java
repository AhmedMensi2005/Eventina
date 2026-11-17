
package com.example.backend.registration;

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

        return registrationRepository.save(registration);
    }
}
