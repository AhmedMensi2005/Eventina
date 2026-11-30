
package com.example.backend.user;

import com.example.backend.user.dto.UserResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class UserService {

    private final UserRepository repo;

    public UserService(UserRepository repo) {
        this.repo = repo;
    }

    // GET ALL / FILTER / SEARCH
    @Transactional(readOnly = true)
    public List<UserResponse> findAll(
        String role,
        Boolean active,
        String search
    ) {
        return repo.findAll()
            .stream()
            .filter(user ->
                role == null ||
                user.getRole().equalsIgnoreCase(role)
            )
            .filter(user ->
                active == null ||
                user.isActive() == active
            )
            .filter(user -> matchesSearch(user, search))
            .map(UserResponse::from)
            .toList();
    }

    private boolean matchesSearch(User user, String search) {
        if (search == null || search.isBlank()) {
            return true;
        }

        String value = search.toLowerCase(Locale.ROOT).trim();

        String fullName = (
            user.getFirstName() + " " +
            user.getLastName()
        ).toLowerCase(Locale.ROOT);

        return fullName.contains(value) ||
            user.getEmail().toLowerCase(Locale.ROOT)
                .contains(value);
    }

    // GET ONE USER
    @Transactional(readOnly = true)
    public UserResponse findById(Long id) {
        User user = getUser(id);
        return UserResponse.from(user);
    }

    // ACTIVATE / DEACTIVATE
    @Transactional
    public UserResponse updateActive(Long id, boolean active) {
        User user = getUser(id);

        user.setActive(active);

        return UserResponse.from(user);
    }

    private User getUser(Long id) {
        return repo.findById(id)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "User not found"
                )
            );
    }
}
