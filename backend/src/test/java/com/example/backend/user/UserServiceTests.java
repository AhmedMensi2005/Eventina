package com.example.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.event.EventResponse;
import com.example.backend.user.dto.UpdateUserRequest;
import com.example.backend.user.dto.UserResponse;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:user-service-tests;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000")
class UserServiceTests {

    @Autowired UserService userService;
    @Autowired UserRepository userRepository;
    @Autowired CompanyRepository companyRepository;
    @Autowired EventRepository eventRepository;

    private Company company;

    @BeforeEach
    void setUp() {
        eventRepository.deleteAll();
        userRepository.deleteAll();
        companyRepository.deleteAll();

        company = new Company();
        company.setName("Acme Events");
        company = companyRepository.saveAndFlush(company);

        Admin admin = new Admin();
        admin.setFirstName("Ada");
        admin.setLastName("Admin");
        admin.setEmail("ada@acme.test");
        admin.setPassword("not-used");
        admin.setActive(true);
        admin.setEmailVerified(true);
        admin.setCompany(company);
        userRepository.saveAndFlush(admin);

        Manager manager = new Manager();
        manager.setFirstName("Mona");
        manager.setLastName("Manager");
        manager.setEmail("mona@acme.test");
        manager.setPassword("not-used");
        manager.setActive(true);
        manager.setEmailVerified(true);
        manager.setCompany(company);
        userRepository.saveAndFlush(manager);

        Organizer organizer = new Organizer();
        organizer.setFirstName("Nina");
        organizer.setLastName("Organizer");
        organizer.setEmail("nina@acme.test");
        organizer.setPassword("not-used");
        organizer.setActive(true);
        organizer.setEmailVerified(true);
        organizer.setCompany(company);
        userRepository.saveAndFlush(organizer);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "ada@acme.test",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void filtersByRole() {
        List<UserResponse> organizers =
                userService.findAll("ORGANIZER", null, null, null);

        assertThat(organizers)
                .extracting(UserResponse::email)
                .containsExactly("nina@acme.test");
    }

    @Test
    void filtersBySearch() {
        List<UserResponse> results =
                userService.findAll(null, null, "mona", null);

        assertThat(results)
                .extracting(UserResponse::email)
                .containsExactly("mona@acme.test");
    }

    @Test
    void sortsByNameByDefault() {
        List<UserResponse> users =
                userService.findAll(null, null, null, null);

        assertThat(users)
                .extracting(UserResponse::email)
                .containsExactly("mona@acme.test", "nina@acme.test");
    }

    @Test
    void sortsByRoleThenName() {
        List<UserResponse> users =
                userService.findAll(null, null, null, "role");

        assertThat(users)
                .extracting(UserResponse::role)
                .containsExactly("MANAGER", "ORGANIZER");
    }

    @Test
    void unknownSortFallsBackToName() {
        List<UserResponse> users =
                userService.findAll(null, null, null, "not-a-sort");

        assertThat(users)
                .extracting(UserResponse::email)
                .containsExactly("mona@acme.test", "nina@acme.test");
    }

    @Test
    void listsEventsAssignedToAnOrganizer() {
        Organizer organizer = organizer();
        Event event = createEvent("Design Summit");

        userService.addEventToUser(organizer.getId(), event.getId());

        List<EventResponse> events =
                userService.findAssignedEvents(organizer.getId());

        assertThat(events)
                .extracting(EventResponse::title)
                .containsExactly("Design Summit");
    }

    @Test
    void removesAnEventFromAnOrganizer() {
        Organizer organizer = organizer();
        Event event = createEvent("Design Summit");

        userService.addEventToUser(organizer.getId(), event.getId());
        UserResponse updated =
                userService.removeEventFromUser(organizer.getId(), event.getId());

        assertThat(updated.eventIds()).isEmpty();
        assertThat(userService.findAssignedEvents(organizer.getId())).isEmpty();
    }

    @Test
    void removesAnEventFromAManager() {
        Manager manager = manager();
        Event event = createEvent("Design Summit");

        userService.addEventToUser(manager.getId(), event.getId());
        UserResponse updated =
                userService.removeEventFromUser(manager.getId(), event.getId());

        assertThat(updated.eventIds()).isEmpty();
        assertThat(eventRepository.findById(event.getId()).orElseThrow()
                .getManager()).isNull();
    }

    @Test
    void rejectsRemovingAnEventThatIsNotAssigned() {
        Organizer organizer = organizer();
        Event event = createEvent("Design Summit");

        assertThatThrownBy(() ->
                userService.removeEventFromUser(organizer.getId(), event.getId()))
                .isInstanceOf(ResponseStatusException.class);
    }

    @Test
    void adminCanChangeAnOrganizerIntoAManager() {
        Organizer organizer = organizer();

        UserResponse updated = userService.updateUser(
                organizer.getId(),
                new UpdateUserRequest(
                        "Nina", "Organizer", "nina@acme.test", "MANAGER"));

        assertThat(updated.role()).isEqualTo("MANAGER");
        assertThat(userRepository.findById(organizer.getId()).orElseThrow())
                .isInstanceOf(Manager.class);
    }

    @Test
    void changingRoleKeepsOtherProfileEdits() {
        Organizer organizer = organizer();

        UserResponse updated = userService.updateUser(
                organizer.getId(),
                new UpdateUserRequest(
                        "Nina", "Renamed", "nina.renamed@acme.test", "MANAGER"));

        assertThat(updated.firstName()).isEqualTo("Nina");
        assertThat(updated.lastName()).isEqualTo("Renamed");
        assertThat(updated.email()).isEqualTo("nina.renamed@acme.test");
        assertThat(updated.role()).isEqualTo("MANAGER");
    }

    @Test
    void changingAManagerRoleReleasesManagedEvents() {
        Manager manager = manager();
        Event event = createEvent("Design Summit");

        userService.addEventToUser(manager.getId(), event.getId());
        userService.updateUser(
                manager.getId(),
                new UpdateUserRequest(
                        "Mona", "Manager", "mona@acme.test", "ORGANIZER"));

        assertThat(eventRepository.findById(event.getId()).orElseThrow()
                .getManager()).isNull();
        assertThat(userService.findAssignedEvents(manager.getId())).isEmpty();
    }

    @Test
    void aManagerCannotChangeRoles() {
        Organizer organizer = organizer();

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "mona@acme.test",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_MANAGER"))));

        assertThatThrownBy(() -> userService.updateUser(
                organizer.getId(),
                new UpdateUserRequest(
                        "Nina", "Organizer", "nina@acme.test", "MANAGER")))
                .isInstanceOfSatisfying(
                        ResponseStatusException.class,
                        error -> assertThat(error.getStatusCode())
                                .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void rejectsAnUnsupportedRole() {
        Organizer organizer = organizer();

        assertThatThrownBy(() -> userService.updateUser(
                organizer.getId(),
                new UpdateUserRequest(
                        "Nina", "Organizer", "nina@acme.test", "PARTICIPANT")))
                .isInstanceOfSatisfying(
                        ResponseStatusException.class,
                        error -> assertThat(error.getStatusCode())
                                .isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void aManagerOnlySeesOrganizersInTheTeamList() {
        authenticateAsManager();

        List<UserResponse> users =
                userService.findAll(null, null, null, null);

        assertThat(users)
                .extracting(UserResponse::email)
                .containsExactly("nina@acme.test");
    }

    @Test
    void aManagerCannotEditAnotherManagerOrTheAdmin() {
        authenticateAsManager();

        Manager otherManager = new Manager();
        otherManager.setFirstName("Olivia");
        otherManager.setLastName("Other");
        otherManager.setEmail("olivia@acme.test");
        otherManager.setPassword("not-used");
        otherManager.setActive(true);
        otherManager.setCompany(company);
        userRepository.saveAndFlush(otherManager);

        assertThatThrownBy(() -> userService.updateUser(
                otherManager.getId(),
                new UpdateUserRequest(
                        "Olivia", "Other", "olivia@acme.test", null)))
                .isInstanceOfSatisfying(
                        ResponseStatusException.class,
                        error -> assertThat(error.getStatusCode())
                                .isEqualTo(HttpStatus.FORBIDDEN));

        assertThatThrownBy(() -> userService.deleteUser(
                userRepository.findByEmailIgnoreCase("ada@acme.test")
                        .orElseThrow().getId()))
                .isInstanceOfSatisfying(
                        ResponseStatusException.class,
                        error -> assertThat(error.getStatusCode())
                                .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void aManagerCanAssignAnOrganizerToAnEventTheyManage() {
        authenticateAsManager();

        Manager manager = manager();
        Event event = createEvent("Managed Summit");
        event.setManager(manager);
        eventRepository.saveAndFlush(event);

        UserResponse updated =
                userService.addEventToUser(organizer().getId(), event.getId());

        assertThat(updated.eventIds()).containsExactly(event.getId());
    }

    @Test
    void aManagerCannotAssignAnOrganizerToAnEventTheyDoNotManage() {
        authenticateAsManager();

        Event event = createEvent("Someone Else Summit");

        assertThatThrownBy(() ->
                userService.addEventToUser(organizer().getId(), event.getId()))
                .isInstanceOfSatisfying(
                        ResponseStatusException.class,
                        error -> assertThat(error.getStatusCode())
                                .isEqualTo(HttpStatus.FORBIDDEN));
    }

    private void authenticateAsManager() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "mona@acme.test",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_MANAGER"))));
    }

    private Organizer organizer() {
        return (Organizer) userRepository
                .findByEmailIgnoreCase("nina@acme.test")
                .orElseThrow();
    }

    private Manager manager() {
        return (Manager) userRepository
                .findByEmailIgnoreCase("mona@acme.test")
                .orElseThrow();
    }

    private Event createEvent(String title) {
        Event event = new Event();
        event.setTitle(title);
        event.setDescription("A sample event used by the tests.");
        event.setCategorie("Conference");
        event.setLocation("Tunis");
        event.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 30));
        event.setEndsAt(LocalDateTime.of(2027, 1, 15, 18, 0));
        event.setCapacity(100);
        event.setCompany(company);

        return eventRepository.saveAndFlush(event);
    }
}
