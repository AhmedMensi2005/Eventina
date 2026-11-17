package com.example.backend.user.dto;

import com.example.backend.user.User;

public record UserResponse(
    Long id,
    String firstName,
    String lastName,
    String email,
    User.UserRole role
) {
    public static UserResponse from(User user) {
        return new UserResponse(
            user.getId(),
            user.getFirstName(),
            user.getLastName(),
            user.getEmail(),
            user.getRole()
        );
    }
}