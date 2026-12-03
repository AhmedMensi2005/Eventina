
package com.example.backend.registration;

import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.ticket.TicketResponse;
import com.example.backend.registration.dto.RegistrationResponse;

@RestController
@RequestMapping("/api/registrations")
@CrossOrigin(origins = "http://localhost:3000")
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
            @RequestParam Long userId) {

        EventRegistration registration =
            registrationService.register(eventId, userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(RegistrationResponse.from(registration));
    }
}
