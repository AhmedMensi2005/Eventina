
package com.example.backend.registration;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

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
            @RequestParam Long userId) {

        EventRegistration registration =
            registrationService.register(eventId, userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(registration);
    }

    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<RegistrationResponse>> getRegistrationsByEvent(
            @PathVariable Long eventId) {

        return ResponseEntity.ok(
            registrationService.getRegistrationsByEvent(eventId)
        );
    }

    @PatchMapping("/{registrationId}/status")
    public ResponseEntity<EventRegistration> updateRegistrationStatus(
            @PathVariable Long registrationId,
            @RequestBody RegistrationStatusRequest request) {

        EventRegistration updated =
            registrationService.updateRegistrationStatus(
                registrationId,
                request.getStatus()
            );

        return ResponseEntity.ok(updated);
    }

    public static class RegistrationStatusRequest {

        private EventRegistration.RegistrationStatus status;

        public EventRegistration.RegistrationStatus getStatus() {
            return status;
        }

        public void setStatus(
                EventRegistration.RegistrationStatus status) {
            this.status = status;
        }
    }
}
