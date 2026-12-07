package com.example.backend.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateUserRequest(

    @NotBlank(message = "First name is required")
    @Size(max = 100, message = "First name is too long")
    String firstName,

    @NotBlank(message = "Last name is required")
    @Size(max = 100, message = "Last name is too long")
    String lastName,

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email address")
    @Size(max = 255, message = "Email is too long")
    String email,

    // Optional. When present and different, the member's staff role changes.
    String role

) {}