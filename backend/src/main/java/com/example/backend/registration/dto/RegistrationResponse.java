package com.example.backend.registration.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.example.backend.event.Event;
import com.example.backend.event.EventObjective;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.user.dto.UserResponse;

public record RegistrationResponse(
        Long id,
        EventDetails event,
        UserResponse user,
        RegistrationStatus status,
        LocalDateTime registeredAt,
        UserResponse participant) {

    public record EventDetails(
            Long id,
            String title,
            String description,
            List<EventObjective> objectives,
            String categorie,
            String location,
            String imageUrl,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            Integer capacity,
            Event.EventStatus status,
            Event.Privacy privacy,
            Long companyId) {
    }

    public static RegistrationResponse from(EventRegistration registration) {
        Event event = registration.getEvent();
        UserResponse participant = UserResponse.from(registration.getParticipant());
        return new RegistrationResponse(
                registration.getId(),
                new EventDetails(
                        event.getId(), event.getTitle(), event.getDescription(), List.copyOf(event.getObjectives()),
                        event.getCategorie(), event.getLocation(), event.getImageUrl(),
                        event.getStartsAt(), event.getEndsAt(), event.getCapacity(),
                        event.getStatus(), event.getPrivacy(), event.getCompany().getId()),
                participant, registration.getStatus(), registration.getRegisteredAt(), participant);
    }
}
