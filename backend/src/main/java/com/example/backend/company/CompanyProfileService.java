package com.example.backend.company;

import com.example.backend.company.dto.CompanyProfileResponse;
import com.example.backend.company.dto.CompanyProfileResponse.Administrator;
import com.example.backend.company.dto.CompanyProfileResponse.RecentEvent;
import com.example.backend.company.dto.CompanyRequest;
import com.example.backend.dashboard.CompanyDashboardResponse;
import com.example.backend.dashboard.CompanyDashboardResponse.EventEntry;
import com.example.backend.dashboard.CompanyDashboardResponse.State;
import com.example.backend.dashboard.CompanyDashboardService;
import com.example.backend.image.ImageKind;
import com.example.backend.image.ImageService;
import com.example.backend.user.Admin;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CompanyProfileService {

    private static final int RECENT_EVENTS = 3;

    private final CompanyRepository companyRepository;
    private final CompanyDashboardService dashboardService;
    private final ImageService images;

    public CompanyProfileService(
            CompanyRepository companyRepository, CompanyDashboardService dashboardService, ImageService images) {
        this.companyRepository = companyRepository;
        this.dashboardService = dashboardService;
        this.images = images;
    }

    @Transactional(readOnly = true)
    public CompanyProfileResponse getProfile() {
        return profileOf(dashboardService.signedInCompany());
    }

    @Transactional
    public CompanyProfileResponse updateProfile(CompanyRequest request) {
        Company company = dashboardService.signedInCompany();
        if (!isSignedInAdmin(company)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can change the company details");
        }

        String email = request.email().toLowerCase(Locale.ROOT);
        if (companyRepository.existsByEmailIgnoreCaseAndIdNot(email, company.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already used by another company");
        }

        company.setName(request.name());
        company.setEmail(email);
        company.setCategory(request.category() == null ? null : CompanyCategory.valueOf(request.category()));
        return profileOf(company);
    }

    @Transactional
    public CompanyProfileResponse replaceLogo(MultipartFile file) {
        Company company = adminCompany();
        String oldKey = company.getLogoKey();
        String newKey = images.store(file, ImageKind.LOGO);

        company.setLogoKey(newKey);
        // The uploaded logo replaces any older address.
        company.setLogoUrl(null);
        try {
            companyRepository.saveAndFlush(company);
        } catch (RuntimeException exception) {
            images.delete(ImageKind.LOGO, newKey);
            throw exception;
        }
        images.delete(ImageKind.LOGO, oldKey);
        return profileOf(company);
    }

    @Transactional
    public CompanyProfileResponse removeLogo() {
        Company company = adminCompany();
        String oldKey = company.getLogoKey();

        company.setLogoKey(null);
        company.setLogoUrl(null);
        companyRepository.saveAndFlush(company);
        images.delete(ImageKind.LOGO, oldKey);
        return profileOf(company);
    }

    private Company adminCompany() {
        Company company = dashboardService.signedInCompany();
        if (!isSignedInAdmin(company)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can change the company logo");
        }
        return company;
    }

    // The figures and the status of each event follow the rules of the company dashboard.
    private CompanyProfileResponse profileOf(Company company) {
        CompanyDashboardResponse dashboard = dashboardService.getDashboard();
        int accounts = company.getAdmins().size() + company.getManagers().size() + company.getOrganizers().size();

        return new CompanyProfileResponse(
                company.getName(),
                company.getEmail(),
                company.displayLogo(),
                company.getCategory(),
                isSignedInAdmin(company),
                dashboard.kpis().events(),
                dashboard.kpis().registrations(),
                dashboard.kpis().liveEvents(),
                dashboard.kpis().teamMembers(),
                accounts - dashboard.kpis().teamMembers(),
                dashboard.team(),
                administratorsOf(company),
                countByState(dashboard.events()),
                // The dashboard lists events with the latest start date first.
                dashboard.events().stream()
                        .limit(RECENT_EVENTS)
                        .map(event -> new RecentEvent(event.id(), event.title(), event.startsAt(), event.state()))
                        .toList());
    }

    // The role comes from the database, never from the request.
    private boolean isSignedInAdmin(Company company) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return company.getAdmins().stream().anyMatch(admin -> admin.getEmail().equalsIgnoreCase(email));
    }

    private List<Administrator> administratorsOf(Company company) {
        return company.getAdmins().stream()
                .filter(Admin::isActive)
                .sorted(Comparator.comparing(Admin::getId))
                .map(admin -> new Administrator(
                        admin.getId(), admin.getFirstName(), admin.getLastName(), admin.getEmail()))
                .toList();
    }

    // Every state is present, with 0 when no event has it.
    private Map<State, Integer> countByState(List<EventEntry> events) {
        Map<State, Integer> counts = new EnumMap<>(State.class);
        for (State state : State.values()) counts.put(state, 0);
        events.forEach(event -> counts.merge(event.state(), 1, Integer::sum));
        return counts;
    }
}
