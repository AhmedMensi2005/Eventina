package com.example.backend.company;

import com.example.backend.company.dto.PublicCompanyResponse;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CompanyDirectoryService {

    private final CompanyRepository companies;

    public CompanyDirectoryService(CompanyRepository companies) {
        this.companies = companies;
    }

    public List<PublicCompanyResponse> list() {
        return companies.findAll(Sort.by("name", "id")).stream()
                .map(CompanyDirectoryService::toPublicResponse)
                .toList();
    }

    public PublicCompanyResponse get(Long id) {
        return companies.findById(id)
                .map(CompanyDirectoryService::toPublicResponse)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found"));
    }

    private static PublicCompanyResponse toPublicResponse(Company company) {
        return new PublicCompanyResponse(company.getId(), company.getName(), company.displayLogo(), company.getCategory());
    }
}
