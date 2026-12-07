package com.example.backend.invitation;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.company.Company;
import com.example.backend.invitation.dto.AcceptInvitationRequest;
import com.example.backend.invitation.dto.InvitationDetailsResponse;
import com.example.backend.invitation.dto.InvitationResponse;
import com.example.backend.invitation.dto.InviteUserRequest;
import com.example.backend.notification.InvitationEmailSender;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserService;
import com.example.backend.user.dto.AuthUserResponse;

@Service
public class InvitationService {

    private static final Duration INVITATION_LIFETIME = Duration.ofDays(7);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final InvitationRepository invitationRepository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final InvitationEmailSender emailSender;

    public InvitationService(
            InvitationRepository invitationRepository,
            UserRepository userRepository,
            UserService userService,
            PasswordEncoder passwordEncoder,
            InvitationEmailSender emailSender) {
        this.invitationRepository = invitationRepository;
        this.userRepository = userRepository;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.emailSender = emailSender;
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public InvitationResponse invite(InviteUserRequest request) {
        User inviter = getAuthenticatedUser();
        validateCanInvite(inviter, request.role());

        Company company = getCompany(inviter);
        if (company == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The signed-in account has no company.");
        }

        String email = normalizeEmail(request.email());
        User invitedUser = userRepository.findByEmailIgnoreCase(email).orElse(null);
        Instant now = Instant.now();
        String inviterName = displayName(inviter);

        Invitation invitation;
        if (invitedUser == null) {
            invitedUser = createPendingUser(email, request.role(), company);
            invitation = new Invitation(
                    invitedUser,
                    email,
                    request.role(),
                    company,
                    inviterName,
                    generateUniqueToken(),
                    now,
                    now.plus(INVITATION_LIFETIME));
        } else {
            Invitation pending = validatePendingInvitation(invitedUser, company);

            if (pending.getRole() != request.role()) {
                // A pending invitation can be corrected to another role. The
                // placeholder account is inactive and has no real data yet, so
                // replace it with a fresh account of the requested type.
                if (!(inviter instanceof Admin)) {
                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN,
                            "Only an admin can change the role of a pending invitation.");
                }

                userService.deleteUser(invitedUser.getId());
                userRepository.flush();
                invitedUser = createPendingUser(email, request.role(), company);
                invitation = new Invitation(
                        invitedUser,
                        email,
                        request.role(),
                        company,
                        inviterName,
                        generateUniqueToken(),
                        now,
                        now.plus(INVITATION_LIFETIME));
            } else {
                invitation = pending;
                invitation.refresh(
                        generateUniqueToken(),
                        inviterName,
                        now,
                        now.plus(INVITATION_LIFETIME));
            }
        }

        invitationRepository.saveAndFlush(invitation);

        // Sending happens inside the transaction: if SMTP fails, the pending user
        // and the invitation are rolled back so the admin can retry cleanly.
        emailSender.send(invitation, inviterName);

        return InvitationResponse.from(invitation, invitedUser);
    }

    @Transactional(readOnly = true)
    public InvitationDetailsResponse validate(String token) {
        Invitation invitation = invitationRepository.findByToken(token)
                .orElseThrow(InvitationService::invitationNotFound);

        validateActive(invitation);

        return new InvitationDetailsResponse(
                invitation.getEmail(),
                invitation.getRole(),
                invitation.getCompany().getName(),
                invitation.getInvitedByName(),
                invitation.getExpiresAt());
    }

    @Transactional
    public AuthUserResponse accept(AcceptInvitationRequest request) {
        Invitation invitation = invitationRepository.findByTokenForUpdate(request.token())
                .orElseThrow(InvitationService::invitationNotFound);

        validateActive(invitation);

        User user = invitation.getUser();
        if (user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This invitation has already been accepted.");
        }

        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setActive(true);
        user.setEmailVerified(true);

        invitation.accept(Instant.now());

        userRepository.save(user);
        invitationRepository.save(invitation);

        return AuthUserResponse.from(user);
    }

    private User createPendingUser(String email, StaffRole role, Company company) {
        User user;
        if (role == StaffRole.MANAGER) {
            Manager manager = new Manager();
            manager.setCompany(company);
            user = manager;
        } else {
            Organizer organizer = new Organizer();
            organizer.setCompany(company);
            user = organizer;
        }

        user.setEmail(email);
        // The invited person supplies the real names when accepting. The random
        // password keeps the inactive placeholder account unusable until then.
        user.setFirstName("");
        user.setLastName("");
        user.setPassword(passwordEncoder.encode(generateToken()));
        user.setActive(false);
        user.setEmailVerified(false);

        return userRepository.saveAndFlush(user);
    }

    private Invitation validatePendingInvitation(
            User invitedUser, Company company) {
        if (invitedUser.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This email address is already registered.");
        }

        Invitation invitation = invitationRepository.findByUserId(invitedUser.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "An account with this email address already exists."));

        Long invitedCompanyId = getCompanyId(invitedUser);
        if (invitedCompanyId == null || !invitedCompanyId.equals(company.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This email address belongs to another company.");
        }

        return invitation;
    }

    private void validateCanInvite(User inviter, StaffRole role) {
        boolean allowed = inviter instanceof Admin
                || (inviter instanceof Manager && role == StaffRole.ORGANIZER);

        if (!allowed) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to invite this role.");
        }
    }

    private void validateActive(Invitation invitation) {
        if (invitation.isAccepted()) {
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "This invitation has already been accepted.");
        }
        if (invitation.isExpired(Instant.now())) {
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "This invitation has expired.");
        }
    }

    private String generateUniqueToken() {
        String token;
        do {
            token = generateToken();
        } while (invitationRepository.existsByToken(token));
        return token;
    }

    private static String generateToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private User getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext()
                .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required");
        }

        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"));
    }

    private Company getCompany(User user) {
        if (user instanceof Admin admin) {
            return admin.getCompany();
        }
        if (user instanceof Manager manager) {
            return manager.getCompany();
        }
        if (user instanceof Organizer organizer) {
            return organizer.getCompany();
        }
        return null;
    }

    private Long getCompanyId(User user) {
        Company company = getCompany(user);
        return company == null ? null : company.getId();
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String displayName(User user) {
        String name = (user.getFirstName() + " " + user.getLastName()).trim();
        return name.isEmpty() ? user.getEmail() : name;
    }

    private static ResponseStatusException invitationNotFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found.");
    }
}
