package com.example.backend.schedule;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.user.*;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

// Not @Transactional on purpose: foreign key errors only appear when the delete really commits.
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:event-deletion;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class EventDeletionWithScheduleTests {
    private static final String EVENT = "/api/events/{id}";

    @Autowired MockMvc mvc;
    @Autowired EventRepository events;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired ScheduleItemRepository items;
    @Autowired RegistrationRepository registrations;
    @Autowired PasswordEncoder passwordEncoder;

    private Event event;
    private Event otherEvent;
    private Participant participant;

    @BeforeEach
    void setUp() {
        registrations.deleteAll(); items.deleteAll(); events.deleteAll();
        users.deleteAll(); companies.deleteAll();

        Company company = company("Own company");
        Company otherCompany = company("Other company");

        Admin admin = new Admin(); admin.setCompany(company); user(admin, "admin");
        Manager manager = new Manager(); manager.setCompany(company); user(manager, "manager");
        Organizer organizer = new Organizer(); organizer.setCompany(company); user(organizer, "organizer");
        Admin otherAdmin = new Admin(); otherAdmin.setCompany(otherCompany); user(otherAdmin, "other-admin");
        Manager otherManager = new Manager(); otherManager.setCompany(otherCompany); user(otherManager, "other-manager");
        Organizer otherOrganizer = new Organizer(); otherOrganizer.setCompany(otherCompany); user(otherOrganizer, "other-organizer");
        participant = new Participant(); user(participant, "participant");

        event = event(company);
        event.setManager(manager);
        event.addOrganizer(organizer);
        events.saveAndFlush(event);
        otherEvent = event(otherCompany);
        item(event, "Welcome");
        item(event, "Closing", 14);
        item(otherEvent, "Elsewhere");
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin:ADMIN", "manager:MANAGER"})
    void companyAdminAndEventManagerCanDeleteAnEventWithSessions(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(delete(EVENT, event.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isNoContent());

        assertThat(events.existsById(event.getId())).isFalse();
        assertThat(items.findAll()).extracting(ScheduleItem::getTitle).containsExactly("Elsewhere");
        assertThat(events.existsById(otherEvent.getId())).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"other-admin:ADMIN", "other-manager:MANAGER", "other-organizer:ORGANIZER",
            "organizer:ORGANIZER"})
    void accountsOutsideTheEventScopeCannotDeleteTheEvent(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(delete(EVENT, event.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());

        assertNothingDeleted();
    }

    @Test
    void sessionsAreKeptWhenTheEventItselfCannotBeDeleted() {
        // A registration still points to the event, so the database refuses to delete it.
        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registrations.saveAndFlush(registration);

        assertThatThrownBy(() -> mvc.perform(delete(EVENT, event.getId()).with(as("admin", "ADMIN"))))
                .hasStackTraceContaining("EVENT_REGISTRATIONS");

        assertNothingDeleted();
    }

    @Test
    void deletingWithoutTokenIsUnauthorized() throws Exception {
        mvc.perform(delete(EVENT, event.getId())).andExpect(status().isUnauthorized());
        assertNothingDeleted();
    }

    @ParameterizedTest
    @ValueSource(strings = {"participant:PARTICIPANT", "participant:ADMIN", "unknown:ADMIN"})
    void othersCannotDeleteTheEvent(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(delete(EVENT, event.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
        // The old address without /api reaches the same service, so it is protected too.
        mvc.perform(delete("/events/{id}", event.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());

        assertNothingDeleted();
    }

    @Test
    void deletingAnUnknownEventIsNotFound() throws Exception {
        mvc.perform(delete(EVENT, 999999).with(as("admin", "ADMIN"))).andExpect(status().isNotFound());
        assertNothingDeleted();
    }

    // Uses a token issued by the real login, not a simulated one.
    @Test
    void aNormalAdminAccountCanLogInAndDeleteItsCompanysEvent() throws Exception {
        Admin admin = new Admin();
        admin.setCompany(event.getCompany());
        admin.setFirstName("Real"); admin.setLastName("Admin");
        admin.setEmail("real-admin@example.test");
        admin.setPassword(passwordEncoder.encode("Test-password-1"));
        users.saveAndFlush(admin);

        String login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"real-admin@example.test\",\"password\":\"Test-password-1\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(login, "$.accessToken");

        mvc.perform(delete(EVENT, event.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        assertThat(events.existsById(event.getId())).isFalse();
    }

    private void assertNothingDeleted() {
        assertThat(events.existsById(event.getId())).isTrue();
        assertThat(items.findAll()).extracting(ScheduleItem::getTitle)
                .containsExactlyInAnyOrder("Welcome", "Closing", "Elsewhere");
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private Company company(String name) {
        Company company = new Company();
        company.setName(name);
        return companies.saveAndFlush(company);
    }

    private void user(User user, String name) {
        user.setFirstName(name);
        user.setLastName("Test");
        user.setEmail(name + "@example.test");
        user.setPassword("unused-test-password");
        users.saveAndFlush(user);
    }

    private Event event(Company company) {
        Event created = new Event();
        created.setCompany(company);
        created.setTitle("Event to delete"); created.setDescription("Deletion test");
        created.setCategorie("Technology"); created.setLocation("Tunis"); created.setCapacity(50);
        created.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 0));
        created.setEndsAt(LocalDateTime.of(2027, 1, 15, 17, 0));
        return events.saveAndFlush(created);
    }

    private void item(Event owner, String title) {
        item(owner, title, 10);
    }

    private void item(Event owner, String title, int hour) {
        ScheduleItem created = new ScheduleItem();
        created.setEvent(owner);
        created.setTitle(title);
        created.setStartsAt(LocalDateTime.of(2027, 1, 15, hour, 0));
        created.setEndsAt(LocalDateTime.of(2027, 1, 15, hour + 1, 0));
        items.saveAndFlush(created);
    }
}
