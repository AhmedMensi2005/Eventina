package com.example.backend.invitation.dto;

import com.example.backend.invitation.StaffRole;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InviteUserRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        @Size(max = 254)
        String email,

        @NotNull(message = "Role is required")
        StaffRole role) {
}
