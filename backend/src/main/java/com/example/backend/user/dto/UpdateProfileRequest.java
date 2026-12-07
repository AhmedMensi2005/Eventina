package com.example.backend.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The only values an account can change about itself. Other JSON fields are ignored. */
public record UpdateProfileRequest(
    @NotBlank(message = "First name is required")
    @Size(max = 100, message = "First name must be at most 100 characters")
    String firstName,

    @NotBlank(message = "Last name is required")
    @Size(max = 100, message = "Last name must be at most 100 characters")
    String lastName,

    @NotBlank(message = "Email is required")
    // An empty value passes both format rules, so it only gets the "required" message.
    @Email(message = "Enter a valid email address")
    @Pattern(regexp = "$|[^@\\s]+@[^@\\s]+\\.[^@\\s]+", message = "Enter a valid email address")
    @Size(max = 255, message = "Email must be at most 255 characters")
    String email
) {
    // Spaces around a value are removed before it is validated.
    public UpdateProfileRequest {
        firstName = firstName == null ? null : firstName.trim();
        lastName = lastName == null ? null : lastName.trim();
        email = email == null ? null : email.trim();
    }
}
