package com.example.backend.company;

import com.example.backend.company.dto.CompanyProfileResponse;
import com.example.backend.company.dto.CompanyRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/company/profile")
public class CompanyProfileController {

    private final CompanyProfileService companyProfileService;

    public CompanyProfileController(CompanyProfileService companyProfileService) {
        this.companyProfileService = companyProfileService;
    }

    // The company comes from the token, so no request carries a company ID.
    @GetMapping
    public ResponseEntity<CompanyProfileResponse> getProfile() {
        return noStore(companyProfileService.getProfile());
    }

    @PutMapping
    public ResponseEntity<CompanyProfileResponse> updateProfile(@Valid @RequestBody CompanyRequest request) {
        return noStore(companyProfileService.updateProfile(request));
    }

    // Only an admin of the company may change the logo; the service checks it.
    @PutMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CompanyProfileResponse> replaceLogo(@RequestPart("file") MultipartFile file) {
        return noStore(companyProfileService.replaceLogo(file));
    }

    @DeleteMapping("/logo")
    public ResponseEntity<CompanyProfileResponse> removeLogo() {
        return noStore(companyProfileService.removeLogo());
    }

    private ResponseEntity<CompanyProfileResponse> noStore(CompanyProfileResponse body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
