package com.example.backend.auth.dto;

import com.example.backend.user.dto.AuthUserResponse;

public record AuthResponse(
    String accessToken,
    String tokenType,
    long expiresIn,
    AuthUserResponse user
) {}