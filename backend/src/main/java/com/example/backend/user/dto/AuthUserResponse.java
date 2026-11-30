package com.example.backend.user.dto;

import com.example.backend.user.User;

public record AuthUserResponse(
    Long id,
    String firstName,
    String lastName,
    String email,
    String role
) {
    public static AuthUserResponse from(User user) {
        return new AuthUserResponse(
            user.getId(),
            user.getFirstName(),
            user.getLastName(),
            user.getEmail(),
            user.getRole()
        );
    }
}