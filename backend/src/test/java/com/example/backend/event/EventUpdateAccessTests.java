package com.example.backend.event;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.user.*;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:event-update;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class EventUpdateAccessTests {
    private static final String EVENT = "/api/events/{id}";
    private static final String BODY = """
        {"title":"Changed title","description":"Changed description",
         "categorie":"Technology","location":"Tunis","startsAt":"2027-01-15T09:30:00",
         "endsAt":"2027-01-15T12:00:00","capacity":50,"status":"PUBLISHED","privacy":"PUBLIC"}
        """;

    @Autowired MockMvc mvc;
    @Autowired EventRepository events;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;

    private Event event;

    @BeforeEach
    void setUp() {
        Company company = company("Own company");
        Company otherCompany = company("Other company");

        Admin admin = new Admin(); admin.setCompany(company); user(admin, "admin");
        Manager manager = new Manager(); manager.setCompany(company); user(manager, "manager");
        Organizer organizer = new Organizer(); organizer.setCompany(company); user(organizer, "organizer");
        Organizer outsider = new Organizer(); outsider.setCompany(otherCompany); user(outsider, "other-organizer");
        user(new Participant(), "participant");

        event = new Event();
        event.setCompany(company);
        event.setManager(manager);
        event.addOrganizer(organizer);
        event.setTitle("Draft event"); event.setDescription("Not published yet");
        event.setCategorie("Technology"); event.setLocation("Tunis"); event.setCapacity(50);
        event.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 30));
        event.setEndsAt(event.getStartsAt().plusHours(2));
        events.saveAndFlush(event);
    }

    @Test
    void updatingWithoutTokenIsUnauthorized() throws Exception {
        mvc.perform(body(put(EVENT, event.getId()))).andExpect(status().isUnauthorized());
        assertUnchanged();
    }

    @ParameterizedTest
    @ValueSource(strings = {"participant:PARTICIPANT", "participant:ADMIN", "unknown:ADMIN"})
    void othersCannotUpdateTheEvent(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(body(put(EVENT, event.getId())).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
        mvc.perform(body(put("/events/{id}", event.getId())).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());

        assertUnchanged();
    }

    @Test
    void aParticipantCannotPublishADraftToReadItsSchedule() throws Exception {
        RequestPostProcessor participant = as("participant", "PARTICIPANT");

        mvc.perform(body(put(EVENT, event.getId())).with(participant)).andExpect(status().isForbidden());
        mvc.perform(get("/api/events/{id}/schedule", event.getId()).with(participant))
                .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin:ADMIN", "manager:MANAGER"})
    void companyAdminAndEventManagerCanUpdateTheEvent(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(body(put(EVENT, event.getId())).with(as(parts[0], parts[1])))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Changed title"))
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"organizer:ORGANIZER", "other-organizer:ORGANIZER"})
    void organizersCannotUpdateEvenWhenAssigned(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(body(put(EVENT, event.getId())).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
        assertUnchanged();
    }

    @Test
    void updatingAnUnknownEventIsNotFound() throws Exception {
        mvc.perform(body(put(EVENT, 999999)).with(as("admin", "ADMIN"))).andExpect(status().isNotFound());
        assertUnchanged();
    }

    @Test
    void anEventThatHasAlreadyStartedCannotBeUpdated() throws Exception {
        event.setStartsAt(LocalDateTime.now().minusDays(2));
        event.setEndsAt(LocalDateTime.now().minusDays(1));
        events.saveAndFlush(event);

        mvc.perform(body(put(EVENT, event.getId())).with(as("admin", "ADMIN")))
                .andExpect(status().isConflict());
        assertUnchanged();
    }

    private void assertUnchanged() {
        Event stored = events.findById(event.getId()).orElseThrow();
        assertThat(stored.getTitle()).isEqualTo("Draft event");
        assertThat(stored.getStatus()).isEqualTo(Event.EventStatus.DRAFT);
    }

    private static MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder request) {
        return request.contentType(MediaType.APPLICATION_JSON).content(BODY);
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
}
