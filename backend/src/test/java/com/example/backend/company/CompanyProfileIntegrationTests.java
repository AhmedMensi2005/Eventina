package com.example.backend.company;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.user.*;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:company-profile;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class CompanyProfileIntegrationTests {
    private static final String PROFILE = "/api/company/profile";
    private static final LocalDateTime NOW = LocalDateTime.of(2027, 1, 15, 12, 0);

    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EventRepository events;
    @Autowired RegistrationRepository registrations;
    @Autowired EntityManager entityManager;
    @MockitoBean EventClock clock;

    private Company company;
    private Company other;

    @BeforeEach
    void setUp() {
        company = company("Our company", "contact@ours.test");
        other = company("Other company", "contact@other.test");

        Admin admin = new Admin();
        admin.setCompany(company);
        user(admin, "admin", true);
        Admin formerAdmin = new Admin();
        formerAdmin.setCompany(company);
        user(formerAdmin, "former", false);
        Manager manager = new Manager();
        manager.setCompany(company);
        user(manager, "manager", true);
        Organizer organizer = new Organizer();
        organizer.setCompany(company);
        user(organizer, "organizer", true);
        Admin outsider = new Admin();
        outsider.setCompany(other);
        user(outsider, "outsider", true);
        user(new Participant(), "participant", true);

        when(clock.now()).thenReturn(NOW);
    }

    @Test
    void getReturnsTheSignedInCompanyOnlyAndNoParticipantData() throws Exception {
        event(company, "Draft gala", Event.EventStatus.DRAFT, NOW.plusDays(30));
        Event next = event(company, "Launch", Event.EventStatus.PUBLISHED, NOW.plusDays(5));
        event(company, "Summit", Event.EventStatus.PUBLISHED, NOW.minusHours(1));
        event(company, "Old week", Event.EventStatus.PUBLISHED, NOW.minusDays(20));
        event(other, "Their event", Event.EventStatus.PUBLISHED, NOW.plusDays(40));
        register(next, "guest");

        String body = profile("admin", "ADMIN")
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.name").value("Our company"))
                .andExpect(jsonPath("$.email").value("contact@ours.test"))
                .andExpect(jsonPath("$.canEdit").value(true))
                .andExpect(jsonPath("$.events").value(4))
                .andExpect(jsonPath("$.registrations").value(1))
                .andExpect(jsonPath("$.liveEvents").value(1))
                .andExpect(jsonPath("$.teamMembers").value(3))
                .andExpect(jsonPath("$.inactiveMembers").value(1))
                .andExpect(jsonPath("$.team.admins").value(1))
                .andExpect(jsonPath("$.team.managers").value(1))
                .andExpect(jsonPath("$.team.organizers").value(1))
                .andExpect(jsonPath("$.administrators.length()").value(1))
                .andExpect(jsonPath("$.administrators[0].email").value("admin@example.test"))
                .andExpect(jsonPath("$.eventsByState.LIVE").value(1))
                .andExpect(jsonPath("$.eventsByState.UPCOMING").value(1))
                .andExpect(jsonPath("$.eventsByState.FINISHED").value(1))
                .andExpect(jsonPath("$.eventsByState.DRAFT").value(1))
                .andExpect(jsonPath("$.eventsByState.CANCELLED").value(0))
                .andExpect(jsonPath("$.recentEvents.length()").value(3))
                .andExpect(jsonPath("$.recentEvents[0].title").value("Draft gala"))
                .andExpect(jsonPath("$.recentEvents[1].title").value("Launch"))
                .andExpect(jsonPath("$.recentEvents[2].title").value("Summit"))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("guest", "Their event", "outsider");
    }

    @ParameterizedTest
    @CsvSource({"manager, MANAGER", "organizer, ORGANIZER"})
    void otherStaffCanReadButNotEdit(String name, String role) throws Exception {
        profile(name, role).andExpect(jsonPath("$.canEdit").value(false));

        update(name, role, "Hijacked", "hijack@ours.test")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Only admins can change the company details"));
        assertStored(company, "Our company", "contact@ours.test");
    }

    // The role in the token is not trusted: the account in the database decides.
    @ParameterizedTest
    @ValueSource(strings = {"participant", "unknown"})
    void accountsOutsideACompanyAreRefused(String name) throws Exception {
        mvc.perform(get(PROFILE).with(as(name, "ADMIN"))).andExpect(status().isForbidden());
        update(name, "ADMIN", "Hijacked", "hijack@ours.test").andExpect(status().isForbidden());
        assertStored(company, "Our company", "contact@ours.test");
    }

    @Test
    void withoutTokenIsUnauthorized() throws Exception {
        mvc.perform(get(PROFILE)).andExpect(status().isUnauthorized());
        mvc.perform(put(PROFILE).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminUpdatesOnlyTheirCompany() throws Exception {
        update("admin", "ADMIN", "  Zed Events  ", "  Hello@Zed.test ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Zed Events"))
                .andExpect(jsonPath("$.email").value("hello@zed.test"));

        assertStored(company, "Zed Events", "hello@zed.test");
        assertStored(other, "Other company", "contact@other.test");
    }

    @Test
    void adminSavesTheLogoUrlAndAnEmptyLogoIsStoredAsNull() throws Exception {
        updateWithLogo("admin", "ADMIN", "  https://cdn.example.test/logo.png ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl").value("https://cdn.example.test/logo.png"));
        assertStoredLogo("https://cdn.example.test/logo.png");

        updateWithLogo("admin", "ADMIN", "   ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl").value(nullValue()));
        assertStoredLogo(null);
    }

    @ParameterizedTest
    @ValueSource(strings = {"javascript:alert(1)", "data:image/png;base64,AAAA", "ftp://example.test/a.png",
            "example.test/a.png", "https://exa mple.test/a.png", "https://"})
    void logoUrlThatIsNotHttpOrHttpsIsRefused(String logoUrl) throws Exception {
        updateWithLogo("admin", "ADMIN", logoUrl)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("L’adresse du logo doit commencer par http:// ou https://"));
        assertStoredLogo(null);
    }

    @Test
    void tooLongLogoUrlIsRefused() throws Exception {
        updateWithLogo("admin", "ADMIN", "https://example.test/" + "a".repeat(2048))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("L’adresse du logo doit contenir au plus 2048 caractères"));
    }

    @Test
    void adminSavesTheCategoryAndEmptyOrMissingMeansNull() throws Exception {
        updateWithCategory("admin", "ADMIN", "\"club\"")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value("CLUB"));
        assertStoredCategory(CompanyCategory.CLUB);

        updateWithCategory("admin", "ADMIN", "\"  \"")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value(nullValue()));
        assertStoredCategory(null);

        updateWithCategory("admin", "ADMIN", "\"STARTUP\"").andExpect(status().isOk());
        update("admin", "ADMIN", "Our company", "contact@ours.test")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value(nullValue()));
        assertStoredCategory(null);

        updateWithCategory("admin", "ADMIN", "null").andExpect(status().isOk());
        assertStoredCategory(null);
    }

    @ParameterizedTest
    @ValueSource(strings = {"SCHOOL", "start up", "1"})
    void unknownCategoryIsRefused(String category) throws Exception {
        updateWithCategory("admin", "ADMIN", "\"" + category + "\"")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Category must be one of STARTUP, CLUB, ENTREPRISE, ASSOCIATION"));
        assertStoredCategory(null);
    }

    @Test
    void profileExposesTheCategory() throws Exception {
        company.setCategory(CompanyCategory.ASSOCIATION);
        companies.save(company);
        profile("admin", "ADMIN").andExpect(jsonPath("$.category").value("ASSOCIATION"));
    }

    @Test
    void keepingTheSameEmailIsAllowed() throws Exception {
        update("admin", "ADMIN", "Renamed", "contact@ours.test").andExpect(status().isOk());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "'   '  | a@ours.test        | Company name is required",
            "Name   | ''                 | Contact email is required",
            "Name   | not-an-email       | Enter a valid email address",
            "Name   | name@nodomain      | Enter a valid email address"})
    void invalidValuesAreRefused(String name, String email, String message) throws Exception {
        update("admin", "ADMIN", name, email)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(message));
        assertStored(company, "Our company", "contact@ours.test");
    }

    @Test
    void tooLongNameIsRefused() throws Exception {
        update("admin", "ADMIN", "a".repeat(256), "contact@ours.test")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Company name must be at most 255 characters"));
    }

    @Test
    void emailOfAnotherCompanyIsRefused() throws Exception {
        update("admin", "ADMIN", "Our company", "CONTACT@other.test")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("This email is already used by another company"));
        assertStored(company, "Our company", "contact@ours.test");
    }

    // Reload from the database, so the company's lists of members are up to date.
    private void reload() {
        entityManager.flush();
        entityManager.clear();
    }

    private ResultActions profile(String name, String role) throws Exception {
        reload();
        return mvc.perform(get(PROFILE).with(as(name, role))).andExpect(status().isOk());
    }

    private ResultActions update(String account, String role, String name, String email) throws Exception {
        reload();
        return mvc.perform(put(PROFILE).with(as(account, role))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"" + name + "\",\"email\":\"" + email + "\"}"));
    }

    private ResultActions updateWithLogo(String account, String role, String logoUrl) throws Exception {
        reload();
        return mvc.perform(put(PROFILE).with(as(account, role))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Our company\",\"email\":\"contact@ours.test\",\"logoUrl\":\"" + logoUrl + "\"}"));
    }

    // categoryJson is a raw JSON value: a quoted string or null.
    private ResultActions updateWithCategory(String account, String role, String categoryJson) throws Exception {
        reload();
        return mvc.perform(put(PROFILE).with(as(account, role))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Our company\",\"email\":\"contact@ours.test\",\"category\":" + categoryJson + "}"));
    }

    private void assertStoredCategory(CompanyCategory category) {
        reload();
        assertThat(companies.findById(company.getId()).orElseThrow().getCategory()).isEqualTo(category);
    }

    private void assertStoredLogo(String logoUrl) {
        reload();
        assertThat(companies.findById(company.getId()).orElseThrow().getLogoUrl()).isEqualTo(logoUrl);
    }

    private void assertStored(Company target, String name, String email) {
        reload();
        Company stored = companies.findById(target.getId()).orElseThrow();
        assertThat(stored.getName()).isEqualTo(name);
        assertThat(stored.getEmail()).isEqualTo(email);
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private Company company(String name, String email) {
        Company created = new Company();
        created.setName(name);
        created.setEmail(email);
        return companies.saveAndFlush(created);
    }

    private void user(User user, String name, boolean active) {
        user.setFirstName(name);
        user.setLastName(name);
        user.setEmail(name + "@example.test");
        user.setPassword("unused-test-password");
        user.setActive(active);
        users.saveAndFlush(user);
    }

    private Event event(Company owner, String title, Event.EventStatus status, LocalDateTime startsAt) {
        Event created = new Event();
        created.setCompany(owner);
        created.setTitle(title);
        created.setDescription("Company profile test");
        created.setCategorie("Technology");
        created.setLocation("Tunis");
        created.setCapacity(10);
        created.setStatus(status);
        created.setStartsAt(startsAt);
        created.setEndsAt(startsAt.plusHours(4));
        return events.saveAndFlush(created);
    }

    private void register(Event target, String name) {
        Participant participant = new Participant();
        user(participant, name, true);

        EventRegistration registration = new EventRegistration();
        registration.setEvent(target);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registrations.saveAndFlush(registration);
    }
}
