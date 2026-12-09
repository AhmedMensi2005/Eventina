package com.example.backend.company.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Locale;

public record CompanyRequest(
    @NotBlank(message = "Company name is required")
    @Size(max = 255, message = "Company name must be at most 255 characters")
    String name,

    @NotBlank(message = "Contact email is required")
    @Email(regexp = "^$|[^@\\s]+@[^@\\s]+\\.[^@\\s]+",message = "Enter a valid email address")
    @Size(max = 255, message = "Contact email must be at most 255 characters")
    String email,

    // Optional. An empty value means "no category" and is stored as null.
    @Pattern(regexp = "^(STARTUP|CLUB|ENTREPRISE|ASSOCIATION)$",
            message = "Category must be one of STARTUP, CLUB, ENTREPRISE, ASSOCIATION")
    String category
) {
    // Spaces around a value are removed before it is validated.
    public CompanyRequest {
        name = name == null ? null : name.trim();
        email = email == null ? null : email.trim();
        category = category == null || category.isBlank() ? null : category.trim().toUpperCase(Locale.ROOT);
    }
}
