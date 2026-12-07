package com.example.backend.user;

import com.example.backend.company.Company;
import com.example.backend.user.dto.UserResponse;
import com.example.backend.user.dto.UpdateUserRequest;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class UserService {

    private final UserRepository repo;

    public UserService(UserRepository repo) {
        this.repo = repo;
    }

    // GET USERS
    @Transactional(readOnly = true)
    public List<UserResponse> findAll(
            String role,
            Boolean active,
            String search
    ) {
        User currentUser = getAuthenticatedUser();

        List<User> visibleUsers = new ArrayList<>();

        if (currentUser instanceof Admin admin) {

            Company company = admin.getCompany();

            if (company == null) {
                return List.of();
            }

            visibleUsers.addAll(company.getAdmins());
            visibleUsers.addAll(company.getManagers());
            visibleUsers.addAll(company.getOrganizers());

        } else if (currentUser instanceof Manager manager) {

            Company company = manager.getCompany();

            if (company == null) {
                return List.of();
            }

            visibleUsers.addAll(company.getOrganizers());

        } else {
            return List.of();
        }

        return visibleUsers.stream()
                .filter(user -> !user.getId().equals(currentUser.getId()))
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

    // GET ONE USER
    @Transactional(readOnly = true)
    public UserResponse findById(Long id) {

        User user = getManagedUser(id);

        return UserResponse.from(user);
    }

    // EDIT USER
    @Transactional
    public UserResponse updateUser(
            Long id,
            UpdateUserRequest request
    ) {

        User user = getManagedUser(id);

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (repo.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This email address is already in use"
            );
        }

        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setEmail(email);

        return UserResponse.from(user);
    }

    // ACTIVATE / DEACTIVATE USER
    @Transactional
    public UserResponse updateActive(
            Long id,
            boolean active
    ) {

        User user = getManagedUser(id);

        user.setActive(active);

        return UserResponse.from(user);
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = getManagedUser(id);
        repo.delete(user);
    }

    // GET AUTHENTICATED USER
    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getPrincipal())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return repo.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));
    }

    // FIND USER THAT THE CURRENT USER IS ALLOWED TO MANAGE
    private User getManagedUser(Long id) {

        User currentUser = getAuthenticatedUser();

        User targetUser = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        if (!canManage(currentUser, targetUser)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to manage this user"
            );
        }

        return targetUser;
    }

    // CHECK PERMISSIONS AND COMPANY
    private boolean canManage(User currentUser, User targetUser) {

        if (currentUser.getId().equals(targetUser.getId())) {
            return false;
        }

        Long currentCompanyId = getCompanyId(currentUser);
        Long targetCompanyId = getCompanyId(targetUser);

        if (currentCompanyId == null ||
                !currentCompanyId.equals(targetCompanyId)) {
            return false;
        }

        if (currentUser instanceof Admin) {
            return targetUser instanceof Admin
                    || targetUser instanceof Manager
                    || targetUser instanceof Organizer;
        }

        if (currentUser instanceof Manager) {
            return targetUser instanceof Organizer;
        }

        return false;
    }

    // GET COMPANY ID FROM USER
    private Long getCompanyId(User user) {

        if (user instanceof Admin admin &&
                admin.getCompany() != null) {
            return admin.getCompany().getId();
        }

        if (user instanceof Manager manager &&
                manager.getCompany() != null) {
            return manager.getCompany().getId();
        }

        if (user instanceof Organizer organizer &&
                organizer.getCompany() != null) {
            return organizer.getCompany().getId();
        }

        return null;
    }


    // SEARCH USERS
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
}