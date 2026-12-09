package com.example.backend.company.dto;

import com.example.backend.company.CompanyCategory;

public record PublicCompanyResponse(Long id, String name, String logoUrl, CompanyCategory category) {}
