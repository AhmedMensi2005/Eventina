package com.example.backend.checkin;

import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events/{eventId}/check-ins")
public class CheckInController {
    private final CheckInService service;

    public CheckInController(CheckInService service) { this.service = service; }

    @PostMapping("/verify")
    public ResponseEntity<CheckInResponse> verify(@PathVariable Long eventId, @Valid @RequestBody CheckInRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.verify(eventId, request));
    }

    @PostMapping
    public ResponseEntity<CheckInResponse> confirm(@PathVariable Long eventId, @Valid @RequestBody CheckInRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
            .body(service.confirm(eventId, request));
    }

    @GetMapping
    public ResponseEntity<CheckInPage> list(@PathVariable Long eventId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.list(eventId, page, size, search));
    }

    @GetMapping("/stats")
    public ResponseEntity<CheckInStats> stats(@PathVariable Long eventId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.stats(eventId));
    }
}
