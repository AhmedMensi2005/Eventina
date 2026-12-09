package com.example.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.jayway.jsonpath.JsonPath;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:user-profile;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class UserProfileIntegrationTests {
    private static final String PROFILE = "/api/users/me/profile";
    private static final String PASSWORD = "Password123!";

    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EventRepository events;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired EntityManager entityManager;

    private User admin;
    private User manager;
    private User organizer;

    @BeforeEach
    void setUp() {
        Company company = company("Our company", "contact@ours.test");
        Company other = company("Other company", "contact@other.test");

        Admin newAdmin = new Admin();
        newAdmin.setCompany(company);
        admin = user(newAdmin, "admin", true);
        Manager newManager = new Manager();
        newManager.setCompany(company);
        manager = user(newManager, "manager", true);
        Organizer newOrganizer = new Organizer();
        newOrganizer.setCompany(company);
        organizer = user(newOrganizer, "organizer", true);
        Admin former = new Admin();
        former.setCompany(company);
        user(former, "former", false);
        user(new Participant(), "participant", true);

        // Three company events: the manager runs two, the organizer works on one.
        event(company, "First", newManager, newOrganizer);
        event(company, "Second", newManager, null);
        event(company, "Third", null, null);
        event(other, "Their event", null, null);
    }

    @ParameterizedTest
    @CsvSource({"admin, ADMIN, 3", "manager, MANAGER, 2", "organizer, ORGANIZER, 1"})
    void eachRoleReadsTheirOwnProfileAndEventCount(String name, String role, int count) throws Exception {
        String body = read(name, role)
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.firstName").value(name))
                .andExpect(jsonPath("$.lastName").value(name))
                .andExpect(jsonPath("$.email").value(name + "@example.test"))
                .andExpect(jsonPath("$.role").value(role))
                .andExpect(jsonPath("$.companyName").value("Our company"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.emailVerified").value(true))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.events").value(count))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("password", "participant", "Their event");
    }

    @ParameterizedTest
    @CsvSource({"admin, ADMIN", "manager, MANAGER", "organizer, ORGANIZER"})
    void eachRoleChangesTheirNameWithoutANewToken(String name, String role) throws Exception {
        String body = update(name, role, "  Sarra ", " Ben Ali ", name + "@example.test")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.firstName").value("Sarra"))
                .andExpect(jsonPath("$.profile.lastName").value("Ben Ali"))
                .andExpect(jsonPath("$.profile.emailVerified").value(true))
                .andExpect(jsonPath("$.accessToken").isEmpty())
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("password");
        assertThat(stored(name.equals("admin") ? admin : name.equals("manager") ? manager : organizer)
                .getFirstName()).isEqualTo("Sarra");
    }

    @Test
    void theSameEmailInCapitalsIsNotAChange() throws Exception {
        update("manager", "MANAGER", "manager", "manager", "MANAGER@Example.test")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isEmpty())
                .andExpect(jsonPath("$.profile.emailVerified").value(true));
    }

    @Test
    void anUpdateTouchesOnlyTheSignedInAccountAndOnlyEditableFields() throws Exception {
        reload();
        String password = stored(manager).getPassword();
        String attempt = """
                {"id":%d,"firstName":"New","lastName":"Name","email":"manager@example.test",
                 "role":"ADMIN","active":false,"emailVerified":false,"password":"changed","companyId":999}
                """.formatted(admin.getId());

        mvc.perform(put(PROFILE).with(as("manager", "MANAGER"))
                        .contentType(MediaType.APPLICATION_JSON).content(attempt))
                .andExpect(status().isOk());

        User changed = stored(manager);
        assertThat(changed.getFirstName()).isEqualTo("New");
        assertThat(changed.getRole()).isEqualTo("MANAGER");
        assertThat(changed.isActive()).isTrue();
        assertThat(changed.isEmailVerified()).isTrue();
        assertThat(changed.getPassword()).isEqualTo(password);
        assertThat(((Manager) changed).getCompany().getName()).isEqualTo("Our company");
        assertThat(stored(admin).getFirstName()).isEqualTo("admin");
        assertThat(stored(organizer).getFirstName()).isEqualTo("organizer");
    }

    // Real tokens, because the email is the subject of the token.
    @Test
    void changingTheEmailGivesATokenThatWorksAndMovesTheLogin() throws Exception {
        String oldToken = tokenOf("manager@example.test");

        String body = mvc.perform(put(PROFILE).header(HttpHeaders.AUTHORIZATION, "Bearer " + oldToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("manager", "manager", "New.Address@Example.test")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.email").value("new.address@example.test"))
                .andExpect(jsonPath("$.profile.emailVerified").value(false))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        String newToken = JsonPath.read(body, "$.accessToken");

        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + newToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("new.address@example.test"));
        mvc.perform(get(PROFILE).header(HttpHeaders.AUTHORIZATION, "Bearer " + newToken))
                .andExpect(status().isOk());
        mvc.perform(get(PROFILE).header(HttpHeaders.AUTHORIZATION, "Bearer " + oldToken))
                .andExpect(status().isForbidden());
        login("new.address@example.test").andExpect(status().isOk());
        login("manager@example.test").andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"organizer@example.test", "ORGANIZER@example.test", "participant@example.test"})
    void anEmailThatIsAlreadyUsedIsRefused(String email) throws Exception {
        update("manager", "MANAGER", "Changed", "Changed", email)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("This email address is already in use"));

        assertThat(stored(manager).getEmail()).isEqualTo("manager@example.test");
        assertThat(stored(manager).getFirstName()).isEqualTo("manager");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "'   '  | Name  | a@example.test | First name is required",
            "Name   | ''    | a@example.test | Last name is required",
            "Name   | Name  | ''             | Email is required",
            "Name   | Name  | not-an-email   | Enter a valid email address",
            "Name   | Name  | name@nodomain  | Enter a valid email address"})
    void invalidValuesAreRefused(String first, String last, String email, String message) throws Exception {
        update("manager", "MANAGER", first, last, email)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(message));
        assertThat(stored(manager).getFirstName()).isEqualTo("manager");
    }

    @Test
    void namesAreLimitedToOneHundredCharacters() throws Exception {
        update("manager", "MANAGER", "a".repeat(100), "b".repeat(100), "manager@example.test")
                .andExpect(status().isOk());
        update("manager", "MANAGER", "a".repeat(101), "b", "manager@example.test")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("First name must be at most 100 characters"));
        update("manager", "MANAGER", "a", "b".repeat(101), "manager@example.test")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Last name must be at most 100 characters"));
    }

    @Test
    void anInactiveAccountCannotChangeItsEmailToGetANewToken() throws Exception {
        read("former", "ADMIN").andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));

        update("former", "ADMIN", "former", "former", "again@example.test")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Your account is inactive"));
    }

    // The role in the token is not trusted: the account in the database decides.
    @Test
    void unknownAccountsAreRefused() throws Exception {
        read("unknown", "ADMIN").andExpect(status().isForbidden());
        update("unknown", "ADMIN", "A", "B", "c@example.test").andExpect(status().isForbidden());
    }

    @Test
    void aParticipantReadsOnlyTheirOwnProfile() throws Exception {
        String body = read("participant", "PARTICIPANT")
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.firstName").value("participant"))
                .andExpect(jsonPath("$.email").value("participant@example.test"))
                .andExpect(jsonPath("$.role").value("PARTICIPANT"))
                .andExpect(jsonPath("$.companyName").isEmpty())
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.events").value(0))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("password", "admin@", "manager@", "organizer@");
    }

    @Test
    void aParticipantChangesTheirNameAndEmailWithANewToken() throws Exception {
        String body = update("participant", "PARTICIPANT", " Yassine ", "Trabelsi", "yassine@example.test")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.firstName").value("Yassine"))
                .andExpect(jsonPath("$.profile.email").value("yassine@example.test"))
                .andExpect(jsonPath("$.profile.emailVerified").value(false))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("password");
        // The other accounts are untouched.
        assertThat(stored(manager).getFirstName()).isEqualTo("manager");
    }

    @Test
    void aParticipantCannotTakeAnotherAccountsEmail() throws Exception {
        update("participant", "PARTICIPANT", "A", "B", "manager@example.test")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("This email address is already in use"));
    }

    @Test
    void withoutTokenIsUnauthorized() throws Exception {
        mvc.perform(get(PROFILE)).andExpect(status().isUnauthorized());
        mvc.perform(put(PROFILE).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    // Reload from the database, so the lists of events are up to date.
    private void reload() {
        entityManager.flush();
        entityManager.clear();
    }

    private User stored(User user) {
        reload();
        return users.findById(user.getId()).orElseThrow();
    }

    private ResultActions read(String name, String role) throws Exception {
        reload();
        return mvc.perform(get(PROFILE).with(as(name, role)));
    }

    private ResultActions update(String account, String role, String first, String last, String email)
            throws Exception {
        reload();
        return mvc.perform(put(PROFILE).with(as(account, role))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(first, last, email)));
    }

    private ResultActions login(String email) throws Exception {
        reload();
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}"));
    }

    private String tokenOf(String email) throws Exception {
        return JsonPath.read(login(email).andReturn().getResponse().getContentAsString(), "$.accessToken");
    }

    private static String json(String first, String last, String email) {
        return "{\"firstName\":\"" + first + "\",\"lastName\":\"" + last + "\",\"email\":\"" + email + "\"}";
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

    private User user(User user, String name, boolean active) {
        user.setFirstName(name);
        user.setLastName(name);
        user.setEmail(name + "@example.test");
        user.setPassword(passwordEncoder.encode(PASSWORD));
        user.setActive(active);
        user.setEmailVerified(true);
        return users.saveAndFlush(user);
    }

    private void event(Company owner, String title, Manager runBy, Organizer helper) {
        Event created = new Event();
        created.setCompany(owner);
        created.setTitle(title);
        created.setDescription("User profile test");
        created.setCategorie("Technology");
        created.setLocation("Tunis");
        created.setCapacity(10);
        created.setStatus(Event.EventStatus.DRAFT);
        created.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 0));
        created.setEndsAt(LocalDateTime.of(2027, 1, 15, 13, 0));
        created.setManager(runBy);
        created.addOrganizer(helper);
        events.saveAndFlush(created);
    }
}
