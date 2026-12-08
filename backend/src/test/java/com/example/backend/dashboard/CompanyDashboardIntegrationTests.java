package com.example.backend.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.user.*;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:company-dashboard;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class CompanyDashboardIntegrationTests {
    private static final String DASHBOARD = "/api/company/dashboard";
    // A Friday.
    private static final LocalDateTime NOW = LocalDateTime.of(2027, 1, 15, 12, 0);

    @Autowired MockMvc mvc;
    @Autowired EventRepository events;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired RegistrationRepository registrations;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;
    @MockitoBean EventClock clock;

    private Company company;
    private int guests;

    @BeforeEach
    void setUp() {
        company = company("Our company");
        admin(company, "admin", true, "2026-11-01T10:00:00");
        manager(company, "manager", true, "2027-01-03T10:00:00");
        organizer(company, "organizer", true, "2027-01-04T10:00:00");
        user(new Participant(), "participant");
        user(new Admin(), "homeless");
        when(clock.now()).thenReturn(NOW);
    }

    @Test
    void withoutTokenIsUnauthorized() throws Exception {
        mvc.perform(get(DASHBOARD)).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"participant:PARTICIPANT", "participant:ADMIN", "unknown:ADMIN", "homeless:ADMIN"})
    void nonStaffAndStaffWithoutCompanyAreForbidden(String account) throws Exception {
        String[] parts = account.split(":");
        mvc.perform(get(DASHBOARD).with(as(parts[0], parts[1]))).andExpect(status().isForbidden());
    }

    @Test
    void adminSeesTheWholeCompany() throws Exception {
        event("Ours", Event.EventStatus.PUBLISHED, NOW.plusDays(1), 10);
        entityManager.flush();
        entityManager.clear();

        mvc.perform(get(DASHBOARD).with(as("admin", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.companyName").value("Our company"))
                .andExpect(jsonPath("$.events.length()").value(1));
    }

    @Test
    void managerAndOrganizerOnlySeeTheirOwnEvents() throws Exception {
        Manager managed = (Manager) users.findByEmailIgnoreCase("manager@example.test").orElseThrow();
        Organizer assigned = (Organizer) users.findByEmailIgnoreCase("organizer@example.test").orElseThrow();

        Event managedEvent = event("Managed", Event.EventStatus.PUBLISHED, NOW.plusDays(1), 10);
        managedEvent.setManager(managed);
        events.saveAndFlush(managedEvent);

        Event assignedEvent = event("Assigned", Event.EventStatus.PUBLISHED, NOW.plusDays(2), 10);
        assignedEvent.addOrganizer(assigned);
        events.saveAndFlush(assignedEvent);

        event("Unrelated", Event.EventStatus.PUBLISHED, NOW.plusDays(3), 10);
        entityManager.flush();
        entityManager.clear();

        mvc.perform(get(DASHBOARD).with(as("admin", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events.length()").value(3));

        mvc.perform(get(DASHBOARD).with(as("manager", "MANAGER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.events[0].title").value("Managed"));

        mvc.perform(get(DASHBOARD).with(as("organizer", "ORGANIZER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.events[0].title").value("Assigned"));
    }

    @Test
    void aCompanyWithoutEventsGetsZerosAndEmptyLists() throws Exception {
        dashboard()
                .andExpect(jsonPath("$.nextEvent").isEmpty())
                .andExpect(jsonPath("$.kpis.events").value(0))
                .andExpect(jsonPath("$.kpis.registrations").value(0))
                .andExpect(jsonPath("$.kpis.attendanceRate").isEmpty())
                .andExpect(jsonPath("$.kpis.fillRate").value(0))
                .andExpect(jsonPath("$.registrationsOverTime.last7Days.length()").value(7))
                .andExpect(jsonPath("$.registrationsOverTime.last30Days.length()").value(30))
                .andExpect(jsonPath("$.registrationsOverTime.last12Months.length()").value(12))
                .andExpect(jsonPath("$.registrationsByWeekday.length()").value(7))
                .andExpect(jsonPath("$.categories").isEmpty())
                .andExpect(jsonPath("$.events").isEmpty());
    }

    @Test
    void publishedEventsAreSplitByDateAndTheSoonestUpcomingOneIsNext() throws Exception {
        event("Finished", Event.EventStatus.PUBLISHED, NOW.minusDays(3), 10);
        Event live = event("Live", Event.EventStatus.PUBLISHED, NOW, 10);
        event("Later", Event.EventStatus.PUBLISHED, NOW.plusDays(9), 10);
        Event soon = event("Soon", Event.EventStatus.PUBLISHED, NOW.plusDays(2), 20);
        event("Draft", Event.EventStatus.DRAFT, NOW.plusDays(1), 100);
        event("Cancelled", Event.EventStatus.CANCELLED, NOW.plusDays(1), 100);
        register(soon, RegistrationStatus.CONFIRMED, null, "2027-01-10T10:00:00");
        register(soon, RegistrationStatus.PENDING, null, "2027-01-10T10:00:00");
        register(live, RegistrationStatus.CONFIRMED, null, "2027-01-10T10:00:00");

        dashboard()
                .andExpect(jsonPath("$.kpis.events").value(6))
                .andExpect(jsonPath("$.kpis.liveEvents").value(1))
                .andExpect(jsonPath("$.kpis.upcomingEvents").value(2))
                .andExpect(jsonPath("$.nextEvent.title").value("Soon"))
                .andExpect(jsonPath("$.nextEvent.accepted").value(1))
                .andExpect(jsonPath("$.nextEvent.capacity").value(20))
                // 2 accepted over 40 seats of the live and upcoming events.
                .andExpect(jsonPath("$.kpis.fillRate").value(5))
                // Newest first.
                .andExpect(jsonPath("$.events[0].title").value("Later"))
                .andExpect(jsonPath("$.events[5].title").value("Finished"))
                .andExpect(jsonPath("$.events[?(@.title == 'Live')].state").value("LIVE"))
                .andExpect(jsonPath("$.events[?(@.title == 'Finished')].state").value("FINISHED"))
                .andExpect(jsonPath("$.events[?(@.title == 'Draft')].state").value("DRAFT"))
                .andExpect(jsonPath("$.events[?(@.title == 'Cancelled')].state").value("CANCELLED"))
                .andExpect(jsonPath("$.events[?(@.title == 'Soon')].registrations").value(2));
    }

    @Test
    void attendanceIsPooledOverLiveAndFinishedEventsThatHaveACheckIn() throws Exception {
        Event finished = event("Finished", Event.EventStatus.PUBLISHED, NOW.minusDays(3), 10);
        register(finished, RegistrationStatus.CONFIRMED, NOW.minusDays(3), "2027-01-01T10:00:00");

        Event live = event("Live", Event.EventStatus.PUBLISHED, NOW.minusHours(1), 10);
        register(live, RegistrationStatus.CONFIRMED, NOW, "2027-01-01T10:00:00");
        register(live, RegistrationStatus.CONFIRMED, null, "2027-01-01T10:00:00");
        register(live, RegistrationStatus.CONFIRMED, null, "2027-01-01T10:00:00");
        // A check-in on a refused registration does not count.
        register(live, RegistrationStatus.CANCELLED, NOW, "2027-01-01T10:00:00");

        // Neither of these takes part: no check-in, or not started yet.
        Event silent = event("Silent", Event.EventStatus.PUBLISHED, NOW.minusDays(5), 10);
        register(silent, RegistrationStatus.CONFIRMED, null, "2027-01-01T10:00:00");
        Event upcoming = event("Upcoming", Event.EventStatus.PUBLISHED, NOW.plusDays(5), 10);
        register(upcoming, RegistrationStatus.CONFIRMED, NOW, "2027-01-01T10:00:00");

        dashboard()
                // 2 present over 4 accepted. Averaging the two events would give 67.
                .andExpect(jsonPath("$.kpis.attendanceRate").value(50))
                .andExpect(jsonPath("$.events[?(@.title == 'Finished')].attendanceRate").value(100))
                .andExpect(jsonPath("$.events[?(@.title == 'Live')].attendanceRate").value(33))
                .andExpect(jsonPath("$.events[?(@.title == 'Live')].present").value(1))
                .andExpect(jsonPath("$.events[?(@.title == 'Live')].accepted").value(3))
                .andExpect(jsonPath("$.events[?(@.title == 'Silent' && @.attendanceRate == null)]").isNotEmpty())
                .andExpect(jsonPath("$.events[?(@.title == 'Upcoming' && @.attendanceRate == null)]").isNotEmpty());
    }

    @Test
    void categoriesIgnoreCapitalsAccentsAndSpacesAndKeepTheFiveLargest() throws Exception {
        for (String category : new String[] {"Santé", "Santé", " sante ", "SANTE",
                "Business", "Business", "Business", "Culture", "Culture", "Sport", "Art", "Zoo"}) {
            Event created = event("Event", Event.EventStatus.DRAFT, NOW, 10);
            created.setCategorie(category);
        }

        dashboard()
                .andExpect(jsonPath("$.categories.length()").value(5))
                .andExpect(jsonPath("$.categories[0].name").value("Santé"))
                .andExpect(jsonPath("$.categories[0].count").value(4))
                .andExpect(jsonPath("$.categories[1].name").value("Business"))
                .andExpect(jsonPath("$.categories[2].name").value("Culture"))
                .andExpect(jsonPath("$.categories[3].name").value("Art"))
                .andExpect(jsonPath("$.categories[4].name").value("Sport"));
    }

    @Test
    void onlyActiveAccountsOfThisCompanyAreCounted() throws Exception {
        organizer(company, "inactive", false, "2027-01-05T10:00:00");
        organizer(company("Other company"), "stranger", true, "2027-01-05T10:00:00");

        dashboard()
                .andExpect(jsonPath("$.kpis.teamMembers").value(3))
                .andExpect(jsonPath("$.kpis.membersAddedThisMonth").value(2))
                .andExpect(jsonPath("$.team.admins").value(1))
                .andExpect(jsonPath("$.team.managers").value(1))
                .andExpect(jsonPath("$.team.organizers").value(1));
    }

    @Test
    void registrationsAreGroupedByMonthAndWeekdayWithoutPersonalData() throws Exception {
        Event ours = event("Ours", Event.EventStatus.PUBLISHED, NOW.plusDays(1), 10);
        register(ours, RegistrationStatus.PENDING, null, "2027-01-15T09:00:00"); // Friday
        register(ours, RegistrationStatus.PENDING, null, "2027-01-11T09:00:00"); // Monday
        register(ours, RegistrationStatus.CANCELLED, null, "2026-02-01T00:00:00"); // oldest month, Sunday
        register(ours, RegistrationStatus.PENDING, null, "2026-01-31T23:59:00"); // too old, Saturday

        Company other = company("Other company");
        Event theirs = event("Theirs", Event.EventStatus.PUBLISHED, NOW.plusDays(1), 10);
        theirs.setCompany(other);
        register(theirs, RegistrationStatus.CONFIRMED, null, "2027-01-15T09:00:00");

        String body = dashboard()
                .andExpect(jsonPath("$.events.length()").value(1))
                .andExpect(jsonPath("$.kpis.registrations").value(4))
                .andExpect(jsonPath("$.registrationsOverTime.last12Months[0].start").value("2026-02-01T00:00:00"))
                .andExpect(jsonPath("$.registrationsOverTime.last12Months[0].count").value(1))
                .andExpect(jsonPath("$.registrationsOverTime.last12Months[11].start").value("2027-01-01T00:00:00"))
                .andExpect(jsonPath("$.registrationsOverTime.last12Months[11].count").value(2))
                .andExpect(jsonPath("$.registrationsByWeekday[0]").value(1))
                .andExpect(jsonPath("$.registrationsByWeekday[4]").value(1))
                .andExpect(jsonPath("$.registrationsByWeekday[5]").value(1))
                .andExpect(jsonPath("$.registrationsByWeekday[6]").value(1))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("guest", "@example.test", "Theirs");
    }

    // Reload from the database, so the company's lists of members are up to date.
    private ResultActions dashboard() throws Exception {
        entityManager.flush();
        entityManager.clear();
        return mvc.perform(get(DASHBOARD).with(as("admin", "ADMIN"))).andExpect(status().isOk());
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private Company company(String name) {
        Company created = new Company();
        created.setName(name);
        return companies.saveAndFlush(created);
    }

    private void admin(Company owner, String name, boolean active, String createdAt) {
        Admin admin = new Admin();
        admin.setCompany(owner);
        member(admin, name, active, createdAt);
    }

    private void manager(Company owner, String name, boolean active, String createdAt) {
        Manager manager = new Manager();
        manager.setCompany(owner);
        member(manager, name, active, createdAt);
    }

    private void organizer(Company owner, String name, boolean active, String createdAt) {
        Organizer organizer = new Organizer();
        organizer.setCompany(owner);
        member(organizer, name, active, createdAt);
    }

    private void member(User member, String name, boolean active, String createdAt) {
        member.setActive(active);
        user(member, name);
        // The entity always sets "now" on creation, so the test date is written directly.
        jdbc.update("UPDATE users SET created_at = ? WHERE id = ?", LocalDateTime.parse(createdAt), member.getId());
    }

    private void user(User user, String name) {
        user.setFirstName(name);
        user.setLastName(name);
        user.setEmail(name + "@example.test");
        user.setPassword("unused-test-password");
        users.saveAndFlush(user);
    }

    private Event event(String title, Event.EventStatus status, LocalDateTime startsAt, int capacity) {
        Event created = new Event();
        created.setCompany(company);
        created.setTitle(title);
        created.setDescription("Company dashboard test");
        created.setCategorie("Technology");
        created.setLocation("Tunis");
        created.setCapacity(capacity);
        created.setStatus(status);
        created.setStartsAt(startsAt);
        created.setEndsAt(startsAt.plusHours(4));
        return events.saveAndFlush(created);
    }

    private void register(Event target, RegistrationStatus status, LocalDateTime checkedInAt, String registeredAt) {
        Participant participant = new Participant();
        user(participant, "guest" + guests++);

        EventRegistration registration = new EventRegistration();
        registration.setEvent(target);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registration.setStatus(status);
        registration.setCheckedInAt(checkedInAt);
        registrations.saveAndFlush(registration);

        jdbc.update("UPDATE event_registrations SET registered_at = ? WHERE id = ?",
                LocalDateTime.parse(registeredAt), registration.getId());
        entityManager.refresh(registration);
    }
}
