
package com.example.backend.company.dto;

import com.example.backend.company.Company;

public record CompanyResponse(
    Long id,
    String name,
    String email,
    int adminsCount,
    int managersCount,
    int organizersCount,
    int eventsCount
) {
    public static CompanyResponse from(Company company) {
        return new CompanyResponse(
            company.getId(),
            company.getName(),
            company.getEmail(),
            company.getAdmins().size(),
            company.getManagers().size(),
            company.getOrganizers().size(),
            company.getEvents().size()
        );
    }
}
