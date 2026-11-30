
package com.example.backend.user.dto;

import com.example.backend.user.User;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;

import java.time.LocalDateTime;

public record UserResponse(
    Long id,
    String firstName,
    String lastName,
    String email,
    String role,
    boolean active,
    boolean emailVerified,
    LocalDateTime createdAt,
    int eventsCount
) {
    public static UserResponse from(User user) {
        int eventsCount = 0;

        if (user instanceof Manager manager) {
            eventsCount = manager.getEvents().size();
        } else if (user instanceof Organizer organizer) {
            eventsCount = organizer.getEvents().size();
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
            eventsCount
        );
    }
    
}

