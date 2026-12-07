package com.example.backend.invitation.dto;

import java.time.Instant;

import com.example.backend.invitation.StaffRole;

public record InvitationDetailsResponse(
        String email,
        StaffRole role,
        String companyName,
        String invitedByName,
        Instant expiresAt) {
}
