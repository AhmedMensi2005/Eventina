package com.example.backend.user;

import com.example.backend.event.EventResponse;
import com.example.backend.user.dto.ActiveRequest;
import com.example.backend.user.dto.UpdateUserRequest;
import com.example.backend.user.dto.UserResponse;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<UserResponse> findAll(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String sort
    ) {
        return userService.findAll(role, active, search, sort);
    }

    @GetMapping("/{id}")
    public UserResponse findById(@PathVariable Long id) {
        return userService.findById(id);
    }

    @PutMapping("/{id}")
    public UserResponse updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request
    ) {
        return userService.updateUser(id, request);
    }

    @PatchMapping("/{id}/active")
    public UserResponse updateActive(
            @PathVariable Long id,
            @RequestBody ActiveRequest request
    ) {
        return userService.updateActive(id, request.active());
    }

    @GetMapping("/{id}/assignable-events")
    public List<EventResponse> findAssignableEvents(@PathVariable Long id) {
        return userService.findAssignableEvents(id);
    }

    @GetMapping("/{id}/events")
    public List<EventResponse> findAssignedEvents(@PathVariable Long id) {
        return userService.findAssignedEvents(id);
    }

    @PostMapping("/{id}/events/{eventId}")
    public UserResponse addEventToUser(
            @PathVariable Long id,
            @PathVariable Long eventId
    ) {
        return userService.addEventToUser(id, eventId);
    }

    @DeleteMapping("/{id}/events/{eventId}")
    public UserResponse removeEventFromUser(
            @PathVariable Long id,
            @PathVariable Long eventId
    ) {
        return userService.removeEventFromUser(id, eventId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}