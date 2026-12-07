package com.example.backend.user.dto;

/** accessToken is set only when the email changed, because the old token names the old email. */
public record UpdateProfileResponse(ProfileResponse profile, String accessToken) {}
