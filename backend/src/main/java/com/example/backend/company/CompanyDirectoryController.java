package com.example.backend.company;

import com.example.backend.company.dto.PublicCompanyResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/companies/available")
public class CompanyDirectoryController {

    private final CompanyDirectoryService directory;

    public CompanyDirectoryController(CompanyDirectoryService directory) {
        this.directory = directory;
    }

    @GetMapping
    public List<PublicCompanyResponse> list() {
        return directory.list();
    }

    @GetMapping("/{id}")
    public PublicCompanyResponse get(@PathVariable Long id) {
        return directory.get(id);
    }
}
