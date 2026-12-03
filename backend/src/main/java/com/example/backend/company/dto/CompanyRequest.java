
package com.example.backend.company.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record CompanyRequest(
    @NotBlank
    String name,

    @Email
    String email
) {}
