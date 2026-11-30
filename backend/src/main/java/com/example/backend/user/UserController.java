
package com.example.backend.user;

import com.example.backend.user.dto.ActiveRequest;
import com.example.backend.user.dto.UserResponse;
import org.springframework.web.bind.annotation.*;


import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // GET /users?role=MANAGER&active=true&search=camille
    @GetMapping
    public List<UserResponse> findAll(
        @RequestParam(required = false) String role,
        @RequestParam(required = false) Boolean active,
        @RequestParam(required = false) String search
    ) {
        return userService.findAll(role, active, search);
    }

    // GET /users/{id}
    @GetMapping("/{id}")
    public UserResponse findById(@PathVariable Long id) {
        return userService.findById(id);
    }

    // PATCH /users/{id}/active
    @PatchMapping("/{id}/active")
    public UserResponse updateActive(
        @PathVariable Long id,
        @RequestBody ActiveRequest request
    ) {
        return userService.updateActive(
            id,
            request.active()
        );
    }
}
