package com.example.backend.registration;

import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.ticket.TicketResponse;

@RestController
@RequestMapping("/api/registrations")
@CrossOrigin(origins = {
    "http://localhost:3000",
    "http://localhost:3001"
})
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping
    public ResponseEntity<EventRegistration> register(
            @RequestParam Long eventId,
            @AuthenticationPrincipal Jwt jwt) {

        EventRegistration registration =
            registrationService.register(eventId, jwt.getSubject());

        return ResponseEntity.status(HttpStatus.CREATED).body(registration);
    }

    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<RegistrationResponse>> getRegistrationsByEvent(
            @PathVariable Long eventId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(registrationService.getRegistrationsByEvent(eventId));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<TicketResponse> approve(@PathVariable Long id) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(registrationService.approve(id));
    }

    @PostMapping("/{id}/decline")
    public ResponseEntity<EventRegistration> decline(@PathVariable Long id) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(registrationService.decline(id));
    }
}