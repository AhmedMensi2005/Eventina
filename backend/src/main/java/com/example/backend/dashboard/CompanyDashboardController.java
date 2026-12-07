package com.example.backend.dashboard;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/company/dashboard")
public class CompanyDashboardController {

    private final CompanyDashboardService companyDashboardService;

    public CompanyDashboardController(CompanyDashboardService companyDashboardService) {
        this.companyDashboardService = companyDashboardService;
    }

    // The company comes from the token, so the request carries no company ID.
    @GetMapping
    public ResponseEntity<CompanyDashboardResponse> getDashboard() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(companyDashboardService.getDashboard());
    }
}
