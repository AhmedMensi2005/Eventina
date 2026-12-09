package com.example.backend.registration;

import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.ticket.TicketResponse;
import com.example.backend.registration.dto.MyRegistrationResponse;
import com.example.backend.registration.dto.RegistrationResponse;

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

    @PostMapping("/{id}/approve")
    public ResponseEntity<TicketResponse> approve(@PathVariable Long id) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(registrationService.approve(id));
    }

    @PostMapping
    public ResponseEntity<RegistrationResponse> register(
            @RequestParam Long eventId,
            @RequestParam(required = false) Long userId,
            Authentication authentication) {

        // Both client contracts use the service's existing ownership checks.
        EventRegistration registration = userId == null
            ? registrationService.register(eventId, authentication.getName())
            : registrationService.register(eventId, userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(RegistrationResponse.from(registration));
    }

    /** Registrations of the signed-in participant. It never takes a user id. */
    @GetMapping("/me")
    public ResponseEntity<List<MyRegistrationResponse>> getMyRegistrations(Authentication authentication) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(registrationService.getMyRegistrations(authentication.getName()));
    }

    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<com.example.backend.registration.RegistrationResponse>> getRegistrationsByEvent(
            @PathVariable Long eventId) {

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(registrationService.getRegistrationsByEvent(eventId));
    }

    @PostMapping("/{id}/decline")
    public ResponseEntity<RegistrationResponse> decline(@PathVariable Long id) {
        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(RegistrationResponse.from(registrationService.decline(id)));
    }
}
