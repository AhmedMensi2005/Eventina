package com.example.backend.company.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
    @NotBlank(message = "Company name is required")
    @Size(max = 255, message = "Company name must be at most 255 characters")
    String name,

    @NotBlank(message = "Contact email is required")
    @Email(regexp = "^$|[^@\\s]+@[^@\\s]+\\.[^@\\s]+",message = "Enter a valid email address")
    @Size(max = 255, message = "Contact email must be at most 255 characters")
    String email
) {
    // Spaces around a value are removed before it is validated.
    public CompanyRequest {
        name = name == null ? null : name.trim();
        email = email == null ? null : email.trim();
    }
}
