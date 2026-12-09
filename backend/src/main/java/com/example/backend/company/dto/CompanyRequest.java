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

    // Optional. An empty value means "no logo" and is stored as null.
    @Size(max = 2048, message = "L’adresse du logo doit contenir au plus 2048 caractères")
    @Pattern(regexp = "(?i)^https?://\\S+$", message = "L’adresse du logo doit commencer par http:// ou https://")
    String logoUrl,

    // Optional. An empty value means "no category" and is stored as null.
    @Pattern(regexp = "^(STARTUP|CLUB|ENTREPRISE|ASSOCIATION)$",
            message = "Category must be one of STARTUP, CLUB, ENTREPRISE, ASSOCIATION")
    String category
) {
    // Spaces around a value are removed before it is validated.
    public CompanyRequest {
        name = name == null ? null : name.trim();
        email = email == null ? null : email.trim();
        logoUrl = logoUrl == null || logoUrl.isBlank() ? null : logoUrl.trim();
        category = category == null || category.isBlank() ? null : category.trim().toUpperCase(Locale.ROOT);
    }
}
