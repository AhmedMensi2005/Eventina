package com.example.backend.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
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
import com.example.backend.schedule.ScheduleItem;
import com.example.backend.schedule.ScheduleItemRepository;
import com.example.backend.user.*;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.TimeZone;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:dashboard;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class DashboardIntegrationTests {
    private static final String DASHBOARD = "/api/events/{eventId}/dashboard";
    private static final LocalDateTime START = LocalDateTime.of(2027, 1, 15, 9, 0);
    private static final LocalDateTime END = LocalDateTime.of(2027, 1, 15, 17, 0);

    @Autowired MockMvc mvc;
    @Autowired EventRepository events;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired RegistrationRepository registrations;
    @Autowired ScheduleItemRepository sessions;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;
    @MockitoBean EventClock clock;

    private Company company;
    private Event event;

    @BeforeEach
    void setUp() {
        company = new Company();
        company.setName("Dashboard company");
        companies.saveAndFlush(company);

        Admin admin = new Admin(); admin.setCompany(company); user(admin, "Admin", "Staff", "admin");
        Manager manager = new Manager(); manager.setCompany(company); user(manager, "Manager", "Staff", "manager");
        Organizer organizer = new Organizer(); organizer.setCompany(company);
        user(organizer, "Organizer", "Staff", "organizer");
        user(new Participant(), "Plain", "Participant", "participant");

        event = event(4);
        event.setManager(manager);
        event.addOrganizer(organizer);
        events.saveAndFlush(event);
        when(clock.now()).thenReturn(START.minusDays(1));
    }

    @Test
    void withoutTokenIsUnauthorized() throws Exception {
        mvc.perform(get(DASHBOARD, event.getId())).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"participant:PARTICIPANT", "participant:ADMIN", "unknown:ADMIN"})
    void nonStaffAreForbidden(String account) throws Exception {
        String[] parts = account.split(":");
        mvc.perform(get(DASHBOARD, event.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin:ADMIN", "manager:MANAGER", "organizer:ORGANIZER"})
    void staffCanReadTheDashboard(String account) throws Exception {
        String[] parts = account.split(":");
        mvc.perform(get(DASHBOARD, event.getId()).with(as(parts[0], parts[1])))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.eventId").value(event.getId()));
    }

    @Test
    void unknownEventIsNotFound() throws Exception {
        mvc.perform(get(DASHBOARD, 999999).with(as("admin", "ADMIN"))).andExpect(status().isNotFound());
    }

    @Test
    void anEventWithoutRegistrationsOrSessionsReturnsZerosAndEmptyLists() throws Exception {
        dashboard()
                .andExpect(jsonPath("$.kpis.capacity").value(4))
                .andExpect(jsonPath("$.kpis.total").value(0))
                .andExpect(jsonPath("$.kpis.remainingSeats").value(4))
                .andExpect(jsonPath("$.kpis.fillRate").value(0))
                .andExpect(jsonPath("$.kpis.present").value(0))
                .andExpect(jsonPath("$.kpis.attendanceRate").value(0))
                .andExpect(jsonPath("$.kpis.sessionsCount").value(0))
                .andExpect(jsonPath("$.eventDayCount").value(1))
                .andExpect(jsonPath("$.registrationsByStatus.accepted.count").value(0))
                .andExpect(jsonPath("$.registrationsByStatus.accepted.percentage").value(0))
                .andExpect(jsonPath("$.registrationsByStatus.pending.count").value(0))
                .andExpect(jsonPath("$.registrationsByStatus.refused.count").value(0))
                // The chart axes are complete even without any registration.
                .andExpect(jsonPath("$.registrationsOverTime.lastDay.length()").value(24))
                .andExpect(jsonPath("$.registrationsOverTime.last7Days.length()").value(7))
                .andExpect(jsonPath("$.registrationsOverTime.lastMonth.length()").value(30))
                .andExpect(jsonPath("$.registrationsOverTime.lastDay[?(@.count > 0)]").isEmpty())
                .andExpect(jsonPath("$.registrationsOverTime.lastMonth[?(@.count > 0)]").isEmpty())
                .andExpect(jsonPath("$.participants").isEmpty())
                .andExpect(jsonPath("$.sessions").isEmpty());
    }

    @Test
    void figuresAndParticipantsComeFromThisEventsRegistrations() throws Exception {
        register(event, "Amira", "Zaidi", RegistrationStatus.CONFIRMED, START.plusMinutes(5), "2027-01-02T10:00:00");
        register(event, "Bilel", "amri", RegistrationStatus.CONFIRMED, null, "2027-01-01T23:59:00");
        register(event, "Chaima", "Ben Ali", RegistrationStatus.CONFIRMED, null, "2027-01-02T00:00:00");
        register(event, "Dali", "Chebbi", RegistrationStatus.PENDING, null, "2027-01-04T08:00:00");
        // A check-in time on a cancelled registration must not count as present.
        register(event, "Emna", "Dridi", RegistrationStatus.CANCELLED, START, "2027-01-04T09:00:00");
        register(event(10), "Other", "Event", RegistrationStatus.CONFIRMED, START, "2027-01-03T09:00:00");

        dashboard()
                .andExpect(jsonPath("$.kpis.total").value(5))
                .andExpect(jsonPath("$.kpis.confirmed").value(3))
                .andExpect(jsonPath("$.registrationsByStatus.accepted.count").value(3))
                .andExpect(jsonPath("$.registrationsByStatus.accepted.percentage").value(60))
                .andExpect(jsonPath("$.registrationsByStatus.pending.count").value(1))
                .andExpect(jsonPath("$.registrationsByStatus.pending.percentage").value(20))
                .andExpect(jsonPath("$.registrationsByStatus.refused.count").value(1))
                .andExpect(jsonPath("$.registrationsByStatus.refused.percentage").value(20))
                .andExpect(jsonPath("$.kpis.remainingSeats").value(1))
                .andExpect(jsonPath("$.kpis.fillRate").value(75))
                .andExpect(jsonPath("$.kpis.present").value(1))
                .andExpect(jsonPath("$.kpis.absent").value(2))
                .andExpect(jsonPath("$.kpis.attendanceRate").value(33))
                .andExpect(jsonPath("$.participants.length()").value(5))
                // Sorted by last name, ignoring capitals.
                .andExpect(jsonPath("$.participants[0].lastName").value("amri"))
                .andExpect(jsonPath("$.participants[0].checkedInAt").isEmpty())
                .andExpect(jsonPath("$.participants[4].lastName").value("Zaidi"))
                .andExpect(jsonPath("$.participants[4].status").value("CONFIRMED"))
                .andExpect(jsonPath("$.participants[4].checkedInAt").value("2027-01-15T09:05:00"))
                .andExpect(jsonPath("$.participants[4].password").doesNotExist());
    }

    @Test
    void seatsNeverGoBelowZeroWhenOverbooked() throws Exception {
        Event small = event(1);
        register(small, "One", "Guest", RegistrationStatus.CONFIRMED, null, "2027-01-01T10:00:00");
        register(small, "Two", "Guest", RegistrationStatus.CONFIRMED, null, "2027-01-01T11:00:00");

        mvc.perform(get(DASHBOARD, small.getId()).with(as("admin", "ADMIN")))
                .andExpect(jsonPath("$.kpis.remainingSeats").value(0))
                .andExpect(jsonPath("$.kpis.fillRate").value(200));
    }

    @ParameterizedTest
    @CsvSource({
            "2027-01-15T08:59:59, NOT_STARTED",
            "2027-01-15T09:00:00, IN_PROGRESS",
            "2027-01-15T09:00:01, IN_PROGRESS",
            "2027-01-15T16:59:59, IN_PROGRESS",
            "2027-01-15T17:00:00, ENDED",
            "2027-01-15T17:00:01, ENDED"
    })
    void phaseFollowsTheExactStartAndEndTimes(String now, String phase) throws Exception {
        when(clock.now()).thenReturn(LocalDateTime.parse(now));

        dashboard()
                .andExpect(jsonPath("$.phase").value(phase))
                .andExpect(jsonPath("$.generatedAt").value(now));
    }

    @ParameterizedTest
    @ValueSource(strings = {"2027-01-14T09:00:00", "2027-01-15T09:00:00", "2027-01-15T12:00:00",
            "2027-01-15T17:00:00", "2027-01-16T09:00:00"})
    void aCancelledEventStaysCancelledAtAnyTime(String now) throws Exception {
        event.setStatus(Event.EventStatus.CANCELLED);
        events.saveAndFlush(event);
        when(clock.now()).thenReturn(LocalDateTime.parse(now));

        dashboard().andExpect(jsonPath("$.phase").value("CANCELLED"));
    }

    @Test
    void sessionsCarryTheirEventDayAndDuration() throws Exception {
        event.setEndsAt(END.plusDays(2));
        events.saveAndFlush(event);
        session("Closing", START.plusDays(2), START.plusDays(2).plusMinutes(45));
        session("Opening", START, START.plusMinutes(90));
        session("Night", START.withHour(23), START.plusDays(1).withHour(1));

        dashboard()
                .andExpect(jsonPath("$.eventDayCount").value(3))
                .andExpect(jsonPath("$.kpis.sessionsCount").value(3))
                .andExpect(jsonPath("$.sessions[0].title").value("Opening"))
                .andExpect(jsonPath("$.sessions[0].day").value(1))
                .andExpect(jsonPath("$.sessions[0].durationMinutes").value(90))
                // Past midnight: it belongs to the day it starts.
                .andExpect(jsonPath("$.sessions[1].title").value("Night"))
                .andExpect(jsonPath("$.sessions[1].day").value(1))
                .andExpect(jsonPath("$.sessions[1].durationMinutes").value(120))
                .andExpect(jsonPath("$.sessions[2].day").value(3))
                .andExpect(jsonPath("$.sessions[2].durationMinutes").value(45));
    }

    @ParameterizedTest
    @CsvSource({
            "2027-01-15T23:59:00, 1",
            "2027-01-16T00:00:00, 1",
            "2027-01-16T00:01:00, 2"
    })
    void anEndAtMidnightDoesNotAddADay(String endsAt, int days) throws Exception {
        event.setEndsAt(LocalDateTime.parse(endsAt));
        events.saveAndFlush(event);

        dashboard().andExpect(jsonPath("$.eventDayCount").value(days));
    }

    @Test
    void registrationsAreGroupedByHourAndByDay() throws Exception {
        when(clock.now()).thenReturn(LocalDateTime.parse("2027-01-15T12:30:00"));
        String[] times = {
                "2027-01-15T12:00:00", "2027-01-15T12:29:00", // current hour
                "2027-01-14T13:00:00", // oldest hour of the last day
                "2027-01-14T12:59:00", // one minute too old for the last day
                "2027-01-09T00:00:00", // oldest of the last 7 days
                "2027-01-08T23:59:00",
                "2026-12-17T00:00:00", // oldest of the last 30 days
                "2026-12-16T23:59:00"  // outside every range
        };
        for (int i = 0; i < times.length; i++) {
            register(event, "Guest" + i, "Timeline", RegistrationStatus.PENDING, null, times[i]);
        }

        dashboard()
                .andExpect(jsonPath("$.registrationsOverTime.lastDay[0].start").value("2027-01-14T13:00:00"))
                .andExpect(jsonPath("$.registrationsOverTime.lastDay[0].count").value(1))
                .andExpect(jsonPath("$.registrationsOverTime.lastDay[23].start").value("2027-01-15T12:00:00"))
                .andExpect(jsonPath("$.registrationsOverTime.lastDay[23].count").value(2))
                .andExpect(jsonPath("$.registrationsOverTime.lastDay[?(@.count > 0)]", hasSize(2)))
                .andExpect(jsonPath("$.registrationsOverTime.last7Days[0].start").value("2027-01-09T00:00:00"))
                .andExpect(jsonPath("$.registrationsOverTime.last7Days[0].count").value(1))
                .andExpect(jsonPath("$.registrationsOverTime.last7Days[5].count").value(2))
                .andExpect(jsonPath("$.registrationsOverTime.last7Days[6].count").value(2))
                .andExpect(jsonPath("$.registrationsOverTime.lastMonth[0].start").value("2026-12-17T00:00:00"))
                .andExpect(jsonPath("$.registrationsOverTime.lastMonth[0].count").value(1))
                .andExpect(jsonPath("$.registrationsOverTime.lastMonth[22].count").value(1))
                .andExpect(jsonPath("$.registrationsOverTime.lastMonth[29].count").value(2));
    }

    @Test
    void registrationsAreStampedAndBucketedInTunisiaTime() throws Exception {
        TimeZone serverZone = TimeZone.getDefault();
        // A server far from Tunisia: its own clock would give a clearly different hour.
        TimeZone.setDefault(TimeZone.getTimeZone("Pacific/Kiritimati"));
        try {
            ZoneId tunisia = ZoneId.of("Africa/Tunis");
            LocalDateTime before = LocalDateTime.now(tunisia);
            EventRegistration registration = newRegistration(event, "Farah", "Gharbi", RegistrationStatus.PENDING, null);
            LocalDateTime after = LocalDateTime.now(tunisia);
            when(clock.now()).thenReturn(after);

            assertThat(registration.getRegisteredAt()).isBetween(before.minusSeconds(1), after.plusSeconds(1));
            String hour = registration.getRegisteredAt().truncatedTo(ChronoUnit.HOURS)
                    .format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
            dashboard().andExpect(jsonPath("$.registrationsOverTime.lastDay[?(@.count == 1)].start").value(hour));
        } finally {
            TimeZone.setDefault(serverZone);
        }
    }

    private ResultActions dashboard() throws Exception {
        return mvc.perform(get(DASHBOARD, event.getId()).with(as("organizer", "ORGANIZER")))
                .andExpect(status().isOk());
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private void user(User user, String firstName, String lastName, String name) {
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setEmail(name + "@example.test");
        user.setPassword("unused-test-password");
        users.saveAndFlush(user);
    }

    private Event event(int capacity) {
        Event created = new Event();
        created.setCompany(company);
        created.setTitle("Dashboard event"); created.setDescription("Dashboard test");
        created.setCategorie("Technology"); created.setLocation("Tunis"); created.setCapacity(capacity);
        created.setStartsAt(START);
        created.setEndsAt(END);
        return events.saveAndFlush(created);
    }

    private void register(Event target, String firstName, String lastName, RegistrationStatus status,
            LocalDateTime checkedInAt, String registeredAt) {
        EventRegistration registration = newRegistration(target, firstName, lastName, status, checkedInAt);

        // The entity always sets "now" on creation, so the test date is written directly.
        jdbc.update("UPDATE event_registrations SET registered_at = ? WHERE id = ?",
                LocalDateTime.parse(registeredAt), registration.getId());
        entityManager.refresh(registration);
    }

    private EventRegistration newRegistration(Event target, String firstName, String lastName,
            RegistrationStatus status, LocalDateTime checkedInAt) {
        Participant participant = new Participant();
        user(participant, firstName, lastName, firstName.toLowerCase(java.util.Locale.ROOT));

        EventRegistration registration = new EventRegistration();
        registration.setEvent(target);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registration.setStatus(status);
        registration.setCheckedInAt(checkedInAt);
        return registrations.saveAndFlush(registration);
    }

    private void session(String title, LocalDateTime startsAt, LocalDateTime endsAt) {
        ScheduleItem item = new ScheduleItem();
        item.setEvent(event);
        item.setTitle(title);
        item.setStartsAt(startsAt);
        item.setEndsAt(endsAt);
        sessions.saveAndFlush(item);
    }
}
