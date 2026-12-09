package com.example.backend.config.demo;

/** One line of the demo accounts report. */
public record DemoAccount(
        String company,
        String companyCategory,
        String role,
        String fullName,
        String email,
        String password,
        String notes) {
}
