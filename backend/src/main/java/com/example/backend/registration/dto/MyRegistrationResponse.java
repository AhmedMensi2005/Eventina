package com.example.backend.registration.dto;

import java.time.LocalDateTime;

import com.example.backend.event.Event;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;

/** One registration of the signed-in participant, with only public event data. */
public record MyRegistrationResponse(
        Long id,
        RegistrationStatus status,
        LocalDateTime registeredAt,
        EventSummary event,
        String ticketAccessToken) {

    public record EventSummary(
            Long id,
            String title,
            String categorie,
            String location,
            LocalDateTime startsAt) {
    }

    /** ticketAccessToken is null unless the registration is confirmed and has a ticket. */
    public static MyRegistrationResponse from(EventRegistration registration, String ticketAccessToken) {
        Event event = registration.getEvent();
        return new MyRegistrationResponse(
                registration.getId(),
                registration.getStatus(),
                registration.getRegisteredAt(),
                new EventSummary(event.getId(), event.getTitle(), event.getCategorie(),
                        event.getLocation(), event.getStartsAt()),
                registration.getStatus() == RegistrationStatus.CONFIRMED ? ticketAccessToken : null);
    }
}
