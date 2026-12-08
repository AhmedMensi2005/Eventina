package com.example.backend.schedule;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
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

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:schedule-api;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class ScheduleApiIntegrationTests {
    private static final String LIST = "/api/events/{eventId}/schedule";
    private static final String ITEM = "/api/events/{eventId}/schedule/{itemId}";
    private static final String BODY = """
        {"title":"Workshop","description":"Hands-on",
         "startsAt":"2027-01-15T11:00:00","endsAt":"2027-01-15T12:00:00"}
        """;

    @Autowired MockMvc mvc;
    @Autowired EventRepository events;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired ScheduleItemRepository items;

    private Event event;
    private Event otherEvent;
    private ScheduleItem item;
    private ScheduleItem otherItem;

    @BeforeEach
    void setUp() {
        Company company = company("Own company");
        Company otherCompany = company("Other company");

        Admin admin = new Admin(); admin.setCompany(company); user(admin, "admin");
        Manager manager = new Manager(); manager.setCompany(company); user(manager, "manager");
        Organizer organizer = new Organizer(); organizer.setCompany(company); user(organizer, "organizer");
        Admin outsiderAdmin = new Admin(); outsiderAdmin.setCompany(otherCompany); user(outsiderAdmin, "other-admin");
        Manager outsiderManager = new Manager(); outsiderManager.setCompany(otherCompany); user(outsiderManager, "other-manager");
        Organizer outsider = new Organizer(); outsider.setCompany(otherCompany); user(outsider, "other-organizer");
        user(new Organizer(), "no-company");
        user(new Participant(), "participant");

        event = event(company);
        event.setManager(manager);
        event.addOrganizer(organizer);
        events.saveAndFlush(event);
        otherEvent = event(otherCompany);
        item = item(event, "Welcome");
        otherItem = item(otherEvent, "Elsewhere");
    }

    @Test
    void requestsWithoutTokenAreUnauthorized() throws Exception {
        mvc.perform(get(LIST, event.getId())).andExpect(status().isUnauthorized());
        mvc.perform(get(ITEM, event.getId(), item.getId())).andExpect(status().isUnauthorized());
        mvc.perform(json(post(LIST, event.getId()))).andExpect(status().isUnauthorized());
        mvc.perform(json(put(ITEM, event.getId(), item.getId()))).andExpect(status().isUnauthorized());
        mvc.perform(delete(ITEM, event.getId(), item.getId())).andExpect(status().isUnauthorized());
        assertUnchanged();
    }

    @Test
    void anySignedInUserCanReadTheSchedule() throws Exception {
        event.setStatus(Event.EventStatus.PUBLISHED);
        event.setPrivacy(Event.Privacy.PUBLIC);
        events.saveAndFlush(event);

        mvc.perform(get(LIST, event.getId()).with(as("participant", "PARTICIPANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].eventId").value(event.getId()))
                .andExpect(jsonPath("$[0].title").value("Welcome"));
        mvc.perform(get(ITEM, event.getId(), item.getId()).with(as("participant", "PARTICIPANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Welcome"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"DRAFT:PUBLIC", "DRAFT:PRIVATE", "PUBLISHED:PRIVATE", "CANCELLED:PUBLIC", "CANCELLED:PRIVATE"})
    void unpublishedOrPrivateSchedulesAreReadableOnlyByEventStaff(String state) throws Exception {
        String[] parts = state.split(":");
        event.setStatus(Event.EventStatus.valueOf(parts[0]));
        event.setPrivacy(Event.Privacy.valueOf(parts[1]));
        events.saveAndFlush(event);

        for (String account : new String[] {"participant:PARTICIPANT", "participant:ADMIN", "unknown:ADMIN",
                "other-admin:ADMIN", "other-manager:MANAGER", "other-organizer:ORGANIZER", "no-company:ORGANIZER"}) {
            String[] user = account.split(":");
            mvc.perform(get(LIST, event.getId()).with(as(user[0], user[1]))).andExpect(status().isForbidden());
            mvc.perform(get(ITEM, event.getId(), item.getId()).with(as(user[0], user[1])))
                    .andExpect(status().isForbidden());
        }
        for (String account : new String[] {"admin:ADMIN", "manager:MANAGER", "organizer:ORGANIZER"}) {
            String[] user = account.split(":");
            mvc.perform(get(LIST, event.getId()).with(as(user[0], user[1])))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].title").value("Welcome"));
            mvc.perform(get(ITEM, event.getId(), item.getId()).with(as(user[0], user[1])))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void participantsCannotChangeTheSchedule() throws Exception {
        assertWritesForbidden("participant", "PARTICIPANT");
    }

    @ParameterizedTest
    @ValueSource(strings = {"other-admin:ADMIN", "other-manager:MANAGER", "other-organizer:ORGANIZER",
            "no-company:ORGANIZER", "organizer:ORGANIZER"})
    void accountsOutsideTheEventScopeCannotChangeTheSchedule(String account) throws Exception {
        String[] parts = account.split(":");
        mvc.perform(json(post(LIST, event.getId())).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
        mvc.perform(json(put(ITEM, event.getId(), item.getId())).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
        mvc.perform(delete(ITEM, event.getId(), item.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
        assertUnchanged();
    }

    @Test
    void theRoleClaimedByTheTokenDoesNotReplaceTheStoredAccount() throws Exception {
        assertWritesForbidden("participant", "ADMIN");
        assertWritesForbidden("unknown", "ADMIN");
    }

    @Test
    void aCompanySentByTheClientGivesAParticipantNoAccess() throws Exception {
        Long ownCompanyId = event.getCompany().getId();
        mvc.perform(post(LIST, event.getId()).param("companyId", ownCompanyId.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.replaceFirst("\\{", "{\"companyId\":" + ownCompanyId + ","))
                        .with(as("participant", "PARTICIPANT")))
                .andExpect(status().isForbidden());
        assertUnchanged();
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin:ADMIN", "manager:MANAGER"})
    void companyAdminAndEventManagerCanChangeTheSchedule(String account) throws Exception {
        String[] parts = account.split(":");
        RequestPostProcessor staff = as(parts[0], parts[1]);

        mvc.perform(json(post(LIST, event.getId())).with(staff))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.eventId").value(event.getId()));
        mvc.perform(json(put(ITEM, event.getId(), item.getId()), BODY.replace("11:00", "09:30").replace("12:00", "10:00"))
                        .with(staff))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Workshop"));
        mvc.perform(delete(ITEM, event.getId(), item.getId()).with(staff))
                .andExpect(status().isNoContent());
        assertThat(items.findByEventIdOrderByStartsAtAsc(event.getId())).hasSize(1);
    }

    @Test
    void unknownEventIsNotFound() throws Exception {
        RequestPostProcessor admin = as("admin", "ADMIN");
        mvc.perform(get(LIST, 999999).with(admin)).andExpect(status().isNotFound());
        mvc.perform(json(post(LIST, 999999)).with(admin)).andExpect(status().isNotFound());
        mvc.perform(json(put(ITEM, 999999, item.getId())).with(admin)).andExpect(status().isNotFound());
        mvc.perform(delete(ITEM, 999999, item.getId()).with(admin)).andExpect(status().isNotFound());
        assertUnchanged();
    }

    @Test
    void anItemOfAnotherEventCannotBeReadOrChangedThroughThisEvent() throws Exception {
        RequestPostProcessor admin = as("admin", "ADMIN");
        mvc.perform(get(ITEM, event.getId(), otherItem.getId()).with(admin))
                .andExpect(status().isNotFound());
        mvc.perform(json(put(ITEM, event.getId(), otherItem.getId())).with(admin))
                .andExpect(status().isNotFound());
        mvc.perform(delete(ITEM, event.getId(), otherItem.getId()).with(admin))
                .andExpect(status().isNotFound());
        assertUnchanged();
    }

    private void assertWritesForbidden(String name, String role) throws Exception {
        mvc.perform(json(post(LIST, event.getId())).with(as(name, role))).andExpect(status().isForbidden());
        mvc.perform(json(put(ITEM, event.getId(), item.getId())).with(as(name, role)))
                .andExpect(status().isForbidden());
        mvc.perform(delete(ITEM, event.getId(), item.getId()).with(as(name, role)))
                .andExpect(status().isForbidden());
        assertUnchanged();
    }

    private void assertUnchanged() {
        assertThat(items.findAll()).extracting(ScheduleItem::getTitle)
                .containsExactlyInAnyOrder("Welcome", "Elsewhere");
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request) {
        return json(request, BODY);
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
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
        created.setTitle("Schedule event"); created.setDescription("Schedule test");
        created.setCategorie("Technology"); created.setLocation("Tunis"); created.setCapacity(50);
        created.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 0));
        created.setEndsAt(LocalDateTime.of(2027, 1, 15, 17, 0));
        return events.saveAndFlush(created);
    }

    private ScheduleItem item(Event owner, String title) {
        ScheduleItem created = new ScheduleItem();
        created.setEvent(owner);
        created.setTitle(title);
        created.setStartsAt(LocalDateTime.of(2027, 1, 15, 10, 0));
        created.setEndsAt(LocalDateTime.of(2027, 1, 15, 11, 0));
        return items.saveAndFlush(created);
    }
}
