package com.example.backend.user;

import com.example.backend.auth.security.JwtService;
import com.example.backend.company.Company;
import com.example.backend.event.EventRepository;
import com.example.backend.image.ImageKind;
import com.example.backend.user.dto.ProfileResponse;
import com.example.backend.user.dto.UpdateProfileRequest;
import com.example.backend.user.dto.UpdateProfileResponse;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** The profile of the signed-in account: company staff or participant. */
@Service
public class UserProfileService {

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final JwtService jwtService;

    public UserProfileService(
            UserRepository userRepository,
            EventRepository eventRepository,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile() {
        return profileOf(signedInAccount());
    }

    @Transactional
    public UpdateProfileResponse updateProfile(UpdateProfileRequest request) {
        User user = signedInAccount();
        // A change of email returns a new token, which a deactivated account must not receive.
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is inactive");
        }

        String email = request.email().toLowerCase(Locale.ROOT);
        boolean emailChanged = !email.equalsIgnoreCase(user.getEmail());
        if (emailChanged && userRepository.existsByEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw emailInUse();
        }

        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        if (emailChanged) {
            user.setEmail(email);
            // Nobody has verified the new address.
            user.setEmailVerified(false);
        }

        // Two requests can pass the check above together; the database accepts only one.
        try {
            userRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw emailInUse();
        }

        String accessToken = emailChanged ? jwtService.generateToken(user) : null;
        return new UpdateProfileResponse(profileOf(user), accessToken);
    }

    // The account comes from the database record of the token's owner, never from the request.
    private User signedInAccount() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = authentication == null ? null
                : userRepository.findByEmailIgnoreCase(authentication.getName()).orElse(null);

        if (!(user instanceof Admin || user instanceof Manager || user instanceof Organizer
                || user instanceof Participant)) {
            throw new AccessDeniedException("This account has no profile page");
        }
        return user;
    }

    private ProfileResponse profileOf(User user) {
        Company company = null;
        int events = 0;

        // A participant has no company and runs no events: the page lists their registrations instead.
        // An admin counts the company's events; the other roles count the events they work on.
        if (user instanceof Admin admin) {
            company = admin.getCompany();
            if (company != null) events = eventRepository.findByCompanyId(company.getId()).size();
        } else if (user instanceof Manager manager) {
            company = manager.getCompany();
            events = manager.getEvents().size();
        } else if (user instanceof Organizer organizer) {
            company = organizer.getCompany();
            events = organizer.getEvents().size();
        }

        return new ProfileResponse(
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getRole(),
                company == null ? null : company.getName(),
                user.isActive(),
                user.isEmailVerified(),
                user.getCreatedAt(),
                events,
                ImageKind.AVATAR.urlOf(user.getAvatarKey()));
    }

    private ResponseStatusException emailInUse() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "This email address is already in use");
    }
}
