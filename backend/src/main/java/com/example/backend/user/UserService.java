package com.example.backend.user;

import com.example.backend.company.Company;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.event.EventResponse;
import com.example.backend.invitation.InvitationRepository;
import com.example.backend.user.dto.UserResponse;
import com.example.backend.user.dto.UpdateUserRequest;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class UserService {

    private final UserRepository repo;
    private final EventRepository eventRepository;
    private final InvitationRepository invitationRepository;
    private final EntityManager entityManager;

    public UserService(
            UserRepository repo,
            EventRepository eventRepository,
            InvitationRepository invitationRepository,
            EntityManager entityManager) {
        this.repo = repo;
        this.eventRepository = eventRepository;
        this.invitationRepository = invitationRepository;
        this.entityManager = entityManager;
    }

    // GET USERS
    @Transactional(readOnly = true)
    public List<UserResponse> findAll(
            String role,
            Boolean active,
            String search,
            String sort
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

        List<UserResponse> users = new ArrayList<>(visibleUsers.stream()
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
                .toList());

        users.sort(comparatorFor(sort));

        return users;
    }

    // SORT USERS (unknown keys fall back to name)
    private static Comparator<UserResponse> comparatorFor(String sort) {

        Comparator<UserResponse> byName = Comparator
                .comparing((UserResponse user) ->
                        fullName(user).toLowerCase(Locale.ROOT))
                .thenComparing(user ->
                        user.email().toLowerCase(Locale.ROOT));

        if (sort == null || sort.isBlank()) {
            return byName;
        }

        return switch (sort.toLowerCase(Locale.ROOT)) {
            case "role" -> Comparator
                    .comparingInt((UserResponse user) ->
                            roleRank(user.role()))
                    .thenComparing(byName);

            case "events" -> Comparator
                    .comparingInt(UserResponse::eventsCount)
                    .reversed()
                    .thenComparing(byName);

            case "created" -> Comparator
                    .comparing(UserResponse::createdAt,
                            Comparator.nullsLast(
                                    Comparator.<LocalDateTime>reverseOrder()))
                    .thenComparing(byName);

            default -> byName;
        };
    }

    private static String fullName(UserResponse user) {
        return (user.firstName() + " " + user.lastName()).trim();
    }

    private static int roleRank(String role) {
        return switch (role) {
            case "ADMIN" -> 0;
            case "MANAGER" -> 1;
            case "ORGANIZER" -> 2;
            default -> 3;
        };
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

        String requestedRole = normalizeRole(request.role());

        if (requestedRole != null && !requestedRole.equals(user.getRole())) {
            return changeUserRole(user, requestedRole);
        }

        return UserResponse.from(user);
    }

    // CHANGE A MEMBER'S STAFF ROLE
    // The role is the JPA discriminator of a JOINED inheritance hierarchy, so
    // the row has to move from one subtype table to another while keeping the
    // same user id (events and invitations reference that id).
    private UserResponse changeUserRole(User user, String newRole) {
        User currentUser = getAuthenticatedUser();

        if (!(currentUser instanceof Admin)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only an admin can change a member's role."
            );
        }

        Long id = user.getId();
        Long companyId = getCompanyId(user);

        if (companyId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The member has no company."
            );
        }

        String currentRole = user.getRole();

        // Flush the name/email edits before running native SQL.
        repo.flush();

        // Release the work owned by the old role before its row disappears.
        if ("MANAGER".equals(currentRole)) {
            entityManager.createNativeQuery(
                            "update events set manager_id = null where manager_id = :id")
                    .setParameter("id", id)
                    .executeUpdate();
        } else if ("ORGANIZER".equals(currentRole)) {
            entityManager.createNativeQuery(
                            "delete from event_organizers where organizer_id = :id")
                    .setParameter("id", id)
                    .executeUpdate();
        }

        entityManager.createNativeQuery(
                        "delete from " + roleTable(currentRole) + " where id = :id")
                .setParameter("id", id)
                .executeUpdate();

        entityManager.createNativeQuery(
                        "insert into " + roleTable(newRole)
                                + " (id, company_id) values (:id, :companyId)")
                .setParameter("id", id)
                .setParameter("companyId", companyId)
                .executeUpdate();

        entityManager.createNativeQuery(
                        "update users set role = :role, updated_at = current_timestamp where id = :id")
                .setParameter("role", newRole)
                .setParameter("id", id)
                .executeUpdate();

        // A pending invitation must advertise the corrected role as well.
        entityManager.createNativeQuery(
                        "update invitations set role = :role where user_id = :id")
                .setParameter("role", newRole)
                .setParameter("id", id)
                .executeUpdate();

        // Drop the stale subclass instance and reload the new one.
        entityManager.flush();
        entityManager.clear();

        return UserResponse.from(repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                )));
    }

    private static String normalizeRole(String role) {
        if (role == null || role.isBlank()) {
            return null;
        }

        String value = role.trim().toUpperCase(Locale.ROOT);

        if (!value.equals("ADMIN")
                && !value.equals("MANAGER")
                && !value.equals("ORGANIZER")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Role must be ADMIN, MANAGER or ORGANIZER."
            );
        }

        return value;
    }

    private static String roleTable(String role) {
        return switch (role) {
            case "ADMIN" -> "admins";
            case "MANAGER" -> "managers";
            case "ORGANIZER" -> "organizers";
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported role: " + role
            );
        };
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

        // Release the events assigned to this member before deleting the account,
        // otherwise the event rows would still point to a missing user.
        if (user instanceof Manager manager) {
            for (Event event : new ArrayList<>(manager.getEvents())) {
                event.setManager(null);
                eventRepository.save(event);
            }
            manager.getEvents().clear();
        } else if (user instanceof Organizer organizer) {
            for (Event event : new ArrayList<>(organizer.getEvents())) {
                event.removeOrganizer(organizer);
                eventRepository.save(event);
            }
        }

        // A pending member still has an invitation row pointing at the account.
        // Remove it first so the user row can be deleted without a foreign key error.
        invitationRepository.deleteByUserId(id);

        repo.delete(user);
    }

    // EVENTS THAT CAN BE ASSIGNED TO A MANAGER OR ORGANIZER
    @Transactional(readOnly = true)
    public List<EventResponse> findAssignableEvents(Long id) {
        User user = getManagedUser(id);

        if (!(user instanceof Manager) && !(user instanceof Organizer)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only managers and organizers can be assigned events"
            );
        }

        Long companyId = getCompanyId(user);

        if (companyId == null) {
            return List.of();
        }

        User currentUser = getAuthenticatedUser();

        return eventRepository.findAll().stream()
                .filter(event -> event.getCompany() != null
                        && companyId.equals(event.getCompany().getId()))
                .filter(event -> canAssignToEvent(currentUser, event))
                .filter(event -> isAssignable(user, event))
                .map(EventResponse::from)
                .toList();
    }

    // EVENTS CURRENTLY ASSIGNED TO A MANAGER OR ORGANIZER
    @Transactional(readOnly = true)
    public List<EventResponse> findAssignedEvents(Long id) {
        User user = getManagedUser(id);

        List<Event> events;

        if (user instanceof Manager manager) {
            events = manager.getEvents();
        } else if (user instanceof Organizer organizer) {
            events = organizer.getEvents();
        } else {
            return List.of();
        }

        // A manager only sees the assignments that belong to events they
        // manage, even when looking at another organizer.
        User currentUser = getAuthenticatedUser();

        return events.stream()
                .filter(event -> canAssignToEvent(currentUser, event))
                .sorted(Comparator.comparing(
                        Event::getStartsAt,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(EventResponse::from)
                .toList();
    }

    // ADD AN EVENT TO A MANAGER OR ORGANIZER
    @Transactional
    public UserResponse addEventToUser(Long id, Long eventId) {
        User user = getManagedUser(id);
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Event not found"
                ));

        Long companyId = getCompanyId(user);

        if (companyId == null
                || event.getCompany() == null
                || !companyId.equals(event.getCompany().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This event does not belong to the member's company"
            );
        }

        // Managers may only attach organizers to events they manage.
        requireCanAssignToEvent(getAuthenticatedUser(), event);

        if (user instanceof Organizer organizer) {
            boolean alreadyAssigned = event.getOrganizers().stream()
                    .anyMatch(existing -> existing.getId().equals(organizer.getId()));

            if (alreadyAssigned) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This event is already assigned to this organizer"
                );
            }

            event.addOrganizer(organizer);
        } else if (user instanceof Manager manager) {
            Manager previousManager = event.getManager();

            if (previousManager != null
                    && previousManager.getId().equals(manager.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This event is already assigned to this manager"
                );
            }

            // Assigning a manager also detaches the event from its previous manager.
            if (previousManager != null) {
                previousManager.getEvents().remove(event);
            }

            event.setManager(manager);

            if (!manager.getEvents().contains(event)) {
                manager.getEvents().add(event);
            }
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only managers and organizers can be assigned events"
            );
        }

        eventRepository.save(event);

        return UserResponse.from(user);
    }

    // REMOVE AN EVENT FROM A MANAGER OR ORGANIZER
    @Transactional
    public UserResponse removeEventFromUser(Long id, Long eventId) {
        User user = getManagedUser(id);
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Event not found"
                ));

        Long companyId = getCompanyId(user);

        if (companyId == null
                || event.getCompany() == null
                || !companyId.equals(event.getCompany().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This event does not belong to the member's company"
            );
        }

        // Managers may only detach organizers from events they manage.
        requireCanAssignToEvent(getAuthenticatedUser(), event);

        if (user instanceof Organizer organizer) {
            boolean assigned = event.getOrganizers().stream()
                    .anyMatch(existing -> existing.getId().equals(organizer.getId()));

            if (!assigned) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "This event is not assigned to this organizer"
                );
            }

            event.removeOrganizer(organizer);
        } else if (user instanceof Manager manager) {
            if (event.getManager() == null
                    || !event.getManager().getId().equals(manager.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "This event is not assigned to this manager"
                );
            }

            manager.getEvents().remove(event);
            event.setManager(null);
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only managers and organizers can be assigned events"
            );
        }

        eventRepository.save(event);

        return UserResponse.from(user);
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


    // WHETHER THE SIGNED-IN MANAGER/ADMIN MAY CHANGE THIS EVENT'S STAFF
    private boolean canAssignToEvent(User currentUser, Event event) {
        if (currentUser instanceof Admin admin) {
            return admin.getCompany() != null
                    && event.getCompany() != null
                    && admin.getCompany().getId().equals(event.getCompany().getId());
        }

        if (currentUser instanceof Manager manager) {
            return event.getManager() != null
                    && event.getManager().getId().equals(manager.getId());
        }

        return false;
    }

    private void requireCanAssignToEvent(User currentUser, Event event) {
        if (!canAssignToEvent(currentUser, event)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Managers can only assign organizers to events they manage"
            );
        }
    }

    // WHETHER AN EVENT IS NOT ALREADY ASSIGNED TO THE USER
    private boolean isAssignable(User user, Event event) {
        if (user instanceof Organizer organizer) {
            return event.getOrganizers().stream()
                    .noneMatch(existing -> existing.getId().equals(organizer.getId()));
        }

        if (user instanceof Manager manager) {
            // Events managed by someone else stay listed so they can be reassigned.
            return event.getManager() == null
                    || !event.getManager().getId().equals(manager.getId());
        }

        return false;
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