
package com.example.backend.user.dto;

import com.example.backend.user.*;

import java.time.LocalDateTime;
import java.util.List;

public record UserResponse(
        Long id,
        String firstName,
        String lastName,
        String email,
        String role,
        boolean active,
        boolean emailVerified,
        LocalDateTime createdAt,

        Long companyId,

        List<Long> eventIds,

        List<Long> registrationIds,

        int eventsCount
) {

    public static UserResponse from(User user) {

        Long companyId = null;
        List<Long> eventIds = List.of();
        List<Long> registrationIds = List.of();

        if (user instanceof Admin admin) {

            if (admin.getCompany() != null) {
                companyId = admin.getCompany().getId();
            }

        } else if (user instanceof Manager manager) {

            if (manager.getCompany() != null) {
                companyId = manager.getCompany().getId();
            }

            eventIds = manager.getEvents()
                    .stream()
                    .map(event -> event.getId())
                    .toList();

        } else if (user instanceof Organizer organizer) {

            if (organizer.getCompany() != null) {
                companyId = organizer.getCompany().getId();
            }

            eventIds = organizer.getEvents()
                    .stream()
                    .map(event -> event.getId())
                    .toList();

        } else if (user instanceof Participant participant) {

            registrationIds = participant.getRegistrations()
                    .stream()
                    .map(registration -> registration.getId())
                    .toList();
        }

        return new UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.isEmailVerified(),
                user.getCreatedAt(),
                companyId,
                eventIds,
                registrationIds,
                eventIds.size()
        );
    }
}
