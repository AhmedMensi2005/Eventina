package com.example.backend.user.dto;

import java.time.LocalDateTime;

/** What the signed-in account sees about itself. It never holds the password. */
public record ProfileResponse(
    String firstName,
    String lastName,
    String email,
    String role,
    String companyName,
    boolean active,
    boolean emailVerified,
    LocalDateTime createdAt,
    int events,
    String avatarUrl
) {}
