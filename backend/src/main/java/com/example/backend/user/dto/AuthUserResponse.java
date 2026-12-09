package com.example.backend.user.dto;

import com.example.backend.image.ImageKind;
import com.example.backend.user.User;

public record AuthUserResponse(
    Long id,
    String firstName,
    String lastName,
    String email,
    String role,
    boolean active,
    boolean emailVerified,
    String avatarUrl
) {
    public static AuthUserResponse from(User user) {
        return new AuthUserResponse(
            user.getId(),
            user.getFirstName(),
            user.getLastName(),
            user.getEmail(),
            user.getRole(),
            user.isActive(),
            user.isEmailVerified(),
            ImageKind.AVATAR.urlOf(user.getAvatarKey())
        );
    }
}
