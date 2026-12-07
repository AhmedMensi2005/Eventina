package com.example.backend.invitation.dto;

import java.time.Instant;

import com.example.backend.invitation.Invitation;
import com.example.backend.invitation.StaffRole;
import com.example.backend.user.User;
import com.example.backend.user.dto.UserResponse;

public record InvitationResponse(
        Long id,
        String email,
        StaffRole role,
        Instant expiresAt,
        UserResponse user) {

    public static InvitationResponse from(Invitation invitation, User user) {
        return new InvitationResponse(
                invitation.getId(),
                invitation.getEmail(),
                invitation.getRole(),
                invitation.getExpiresAt(),
                UserResponse.from(user));
    }
}
