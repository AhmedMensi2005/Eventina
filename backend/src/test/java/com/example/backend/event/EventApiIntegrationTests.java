package com.example.backend.event;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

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
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.question.Question;
import com.example.backend.question.QuestionRepository;
import com.example.backend.user.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:event-api;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class EventApiIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired EventRepository events;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired QuestionRepository questions;

    private Company company;
    private Event event;

    private static final String EVENT_BODY = """
        {"title":"Diagnostic event","description":"Synthetic test event",
         "categorie":"Technology","location":"Tunis","startsAt":"2027-01-15T09:30:00",
         "endsAt":"2027-01-15T12:00:00","capacity":50,"status":"PUBLISHED","privacy":"PUBLIC"}
        """;

    @BeforeEach
    void setUp() {
        company = new Company();
        company.setName("Diagnostic company");
        companies.saveAndFlush(company);

        Admin admin = new Admin(); admin.setCompany(company); saveUser(admin, "admin");
        Manager manager = new Manager(); manager.setCompany(company); saveUser(manager, "manager");
        Organizer organizer = new Organizer(); organizer.setCompany(company); saveUser(organizer, "organizer");
        saveUser(new Participant(), "participant");

        event = new Event();
        event.setTitle("Existing event"); event.setDescription("Existing description");
        event.setCategorie("Technology"); event.setLocation("Tunis"); event.setCapacity(50);
        event.setStartsAt(java.time.LocalDateTime.of(2027, 1, 15, 9, 30));
        event.setEndsAt(event.getStartsAt().plusHours(2));
        event.setStatus(Event.EventStatus.PUBLISHED);
        event.setCompany(company); event.setManager(manager); event.addOrganizer(organizer);
        events.saveAndFlush(event);
    }

    private void saveUser(User user, String name) {
        user.setFirstName("Diagnostic"); user.setLastName(name);
        user.setEmail(name + "@example.test"); user.setPassword("unused-test-password");
        users.saveAndFlush(user);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/events", "/events", "/api/events/search", "/api/events/available"})
    void listsReturnFiniteEventJsonWithoutTraversingCompanyOrStaff(String path) throws Exception {
        mvc.perform(get(path).with(as("admin", "ADMIN")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(event.getId()))
            .andExpect(jsonPath("$[0].title").value(event.getTitle()))
            .andExpect(jsonPath("$[0].companyId").value(company.getId()))
            .andExpect(jsonPath("$[0].company").doesNotExist())
            .andExpect(jsonPath("$[0].manager").doesNotExist())
            .andExpect(jsonPath("$[0].organizers").doesNotExist());
    }

    @Test
    void publicDetailsRemainAvailableWithoutAuthentication() throws Exception {
        mvc.perform(get("/api/events/available/{id}", event.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(event.getId()))
            .andExpect(jsonPath("$.company").doesNotExist());
        mvc.perform(get("/api/events")).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin:ADMIN", "manager:MANAGER"})
    void creationUsesAuthenticatedStaffCompanyWhenFormOmitsIt(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(post("/api/events")
                .with(as(parts[0], parts[1]))
                .contentType(MediaType.APPLICATION_JSON).content(EVENT_BODY))
            .andExpect(status().isCreated())
            .andExpect(header().exists("Location"))
            .andExpect(jsonPath("$.companyId").value(company.getId()))
            .andExpect(jsonPath("$.imageUrl").value("/images/eventina-logo.svg"))
            .andExpect(jsonPath("$.company").doesNotExist());
        events.flush();
        assertThat(events.findAll()).hasSize(2);
    }

    @Test
    void organizersCannotCreateEvents() throws Exception {
        mvc.perform(post("/api/events")
                .with(as("organizer", "ORGANIZER"))
                .contentType(MediaType.APPLICATION_JSON).content(EVENT_BODY))
            .andExpect(status().isForbidden());
        assertThat(events.count()).isEqualTo(1);
    }

    @Test
    void participantsCannotCreateEvents() throws Exception {
        mvc.perform(post("/api/events")
                .with(as("participant", "PARTICIPANT"))
                .contentType(MediaType.APPLICATION_JSON).content(EVENT_BODY))
            .andExpect(status().isForbidden());
        assertThat(events.count()).isEqualTo(1);
    }

    @Test
    void existingExplicitCompanyPayloadStillWorks() throws Exception {
        String body = EVENT_BODY.trim();
        body = body.substring(0, body.length() - 1) + ",\"company\":{\"id\":" + company.getId() + "}}";
        mvc.perform(post("/events").with(as("admin", "ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated())
            // The payload company is ignored in favour of the account's company.
            .andExpect(jsonPath("$.companyId").value(company.getId()));
        events.flush();
    }

    @Test
    void updatesKeepTheExistingCompanyAndReturnSafeDetails() throws Exception {
        mvc.perform(put("/api/events/{id}", event.getId())
                .with(as("manager", "MANAGER"))
                .contentType(MediaType.APPLICATION_JSON).content(EVENT_BODY))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.companyId").value(company.getId()));
        mvc.perform(get("/api/events/{id}", event.getId()).with(as("admin", "ADMIN")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Diagnostic event"))
            .andExpect(jsonPath("$.company").doesNotExist());
    }

    @Test
    void organizersCannotUpdateEvenWhenAssigned() throws Exception {
        mvc.perform(put("/api/events/{id}", event.getId())
                .with(as("organizer", "ORGANIZER"))
                .contentType(MediaType.APPLICATION_JSON).content(EVENT_BODY))
            .andExpect(status().isForbidden());
        assertThat(events.findById(event.getId()).orElseThrow().getTitle())
            .isEqualTo("Existing event");
    }

    @Test
    void joinQuestionsReturnEventReferenceWithoutSerializingItsEntityGraph() throws Exception {
        Question question = new Question();
        question.setContent("Why attend?"); question.setType(Question.QuestionType.EVENT_SPECIFIC);
        question.setEvent(event); questions.saveAndFlush(question);
        mvc.perform(get("/questions/event/{id}", event.getId()).with(as("admin", "ADMIN")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].content").value("Why attend?"))
            .andExpect(jsonPath("$[0].event.id").value(event.getId()))
            .andExpect(jsonPath("$[0].event.company").doesNotExist());
    }

    @Test
    void invalidDatesStillFailExistingValidation() throws Exception {
        mvc.perform(post("/api/events").with(as("admin", "ADMIN"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(EVENT_BODY.replace("2027-01-15T12:00:00", "2027-01-14T12:00:00")))
            .andExpect(status().isBadRequest());
        assertThat(events.count()).isEqualTo(1);
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor as(
            String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }
}
