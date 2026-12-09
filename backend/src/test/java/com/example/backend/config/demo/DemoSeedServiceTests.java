package com.example.backend.config.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.answer.AnswerRepository;
import com.example.backend.checkin.CheckInRepository;
import com.example.backend.company.Company;
import com.example.backend.company.CompanyCategory;
import com.example.backend.company.CompanyRepository;
import com.example.backend.config.demo.DemoEvents.EventSpec;
import com.example.backend.config.demo.DemoEvents.TimeState;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventRepository;
import com.example.backend.notification.TicketEmailSender;
import com.example.backend.question.Question;
import com.example.backend.question.QuestionRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.schedule.ScheduleItem;
import com.example.backend.schedule.ScheduleItemRepository;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.Participant;
import com.example.backend.user.UserRepository;

import jakarta.persistence.EntityManager;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:demo-seed;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@Transactional
class DemoSeedServiceTests {

    @Autowired DemoSeedService seedService;
    @Autowired DemoAccountsReader accountsReader;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EventRepository events;
    @Autowired ScheduleItemRepository scheduleItems;
    @Autowired QuestionRepository questions;
    @Autowired AnswerRepository answers;
    @Autowired RegistrationRepository registrations;
    @Autowired TicketRepository tickets;
    @Autowired CheckInRepository checkIns;
    @Autowired EventClock clock;
    @Autowired EntityManager entityManager;
    @MockitoBean TicketEmailSender emailSender;

    private void seed() {
        assertThat(seedService.seedIfAbsent()).isTrue();
        entityManager.flush();
        entityManager.clear();
    }

    private Map<String, Event> eventsByTitle() {
        return events.findAll().stream().collect(Collectors.toMap(Event::getTitle, e -> e));
    }

    @Test
    void createsTheFourCompaniesWithTheirStaffAndTheParticipants() {
        seed();

        assertThat(companies.findAll()).extracting(Company::getCategory).containsExactlyInAnyOrder(
                CompanyCategory.STARTUP, CompanyCategory.CLUB, CompanyCategory.ENTREPRISE, CompanyCategory.ASSOCIATION);
        companies.findAll().forEach(company -> {
            assertThat(company.getAdmins()).hasSize(1);
            assertThat(company.getManagers()).hasSizeBetween(1, 2);
            assertThat(company.getOrganizers()).hasSizeBetween(2, 3);
            assertThat(company.getLogoKey()).isNull();
        });
        assertThat(users.findAll().stream().filter(Participant.class::isInstance)).hasSize(40);
    }

    @Test
    void createsTwelveEventsWithTheExpectedTimeStates() {
        seed();
        LocalDateTime now = clock.now();
        List<Event> all = events.findAll();

        assertThat(all).hasSize(12);
        assertThat(all.stream().filter(e -> !e.getStartsAt().isAfter(now) && e.getEndsAt().isAfter(now))).hasSize(3);
        assertThat(all.stream().filter(e -> e.getStartsAt().isAfter(now))).hasSize(5);
        assertThat(all.stream().filter(e -> !e.getEndsAt().isAfter(now))).hasSize(4);
        all.forEach(event -> {
            assertThat(event.getStatus()).isEqualTo(Event.EventStatus.PUBLISHED);
            assertThat(event.getPrivacy()).isEqualTo(Event.Privacy.PUBLIC);
            assertThat(event.getImageUrl()).isNull();
            assertThat(event.getObjectives()).hasSizeBetween(3, 4);
            assertThat(event.getManager().getCompany().getId()).isEqualTo(event.getCompany().getId());
            assertThat(event.getOrganizers()).isNotEmpty().allSatisfy(organizer ->
                    assertThat(organizer.getCompany().getId()).isEqualTo(event.getCompany().getId()));
        });
    }

    @Test
    void liveEventsReallyHaveAFinishedARunningAndALaterSession() {
        seed();
        LocalDateTime now = clock.now();

        List<Event> live = events.findAll().stream()
                .filter(e -> !e.getStartsAt().isAfter(now) && e.getEndsAt().isAfter(now)).toList();
        assertThat(live).hasSize(3);
        live.forEach(event -> {
            List<ScheduleItem> items = scheduleItems.findByEventIdOrderByStartsAtAsc(event.getId());
            assertThat(items.stream().filter(i -> !i.getEndsAt().isAfter(now))).hasSizeGreaterThanOrEqualTo(1);
            assertThat(items.stream().filter(i -> !i.getStartsAt().isAfter(now) && i.getEndsAt().isAfter(now))).hasSize(1);
            assertThat(items.stream().filter(i -> i.getStartsAt().isAfter(now))).hasSizeGreaterThanOrEqualTo(1);
        });
    }

    @Test
    void everyEventHasFourToSixSessionsInsideItsTimeWindowWithASpeakerLine() {
        seed();

        events.findAll().forEach(event -> {
            List<ScheduleItem> items = scheduleItems.findByEventIdOrderByStartsAtAsc(event.getId());
            assertThat(items).hasSizeBetween(4, 6);
            assertThat(items).allSatisfy(item -> {
                assertThat(item.getStartsAt()).isAfterOrEqualTo(event.getStartsAt());
                assertThat(item.getEndsAt()).isBeforeOrEqualTo(event.getEndsAt());
                assertThat(item.getDescription()).isNotBlank();
            });
        });
    }

    @Test
    void everyEventHasAJoinFormWithOnlyEventSpecificQuestionsAndNoDefaultOnes() {
        seed();

        assertThat(questions.findAll()).allSatisfy(question ->
                assertThat(question.getType()).isEqualTo(Question.QuestionType.EVENT_SPECIFIC));
        events.findAll().forEach(event -> {
            long count = questions.findAll().stream()
                    .filter(q -> q.getEvent().getId().equals(event.getId())).count();
            assertThat(count).isBetween(3L, 4L);
        });
    }

    @Test
    void registrationCountsPerStateMatchThePlanAndTheEmptyEventHasNone() {
        seed();
        Map<String, Event> byTitle = eventsByTitle();

        for (EventSpec spec : DemoEvents.all()) {
            List<EventRegistration> regs = registrations.findByEventId(byTitle.get(spec.content().title()).getId());
            assertThat(count(regs, RegistrationStatus.PENDING)).isEqualTo(spec.crowd().pending());
            assertThat(count(regs, RegistrationStatus.CONFIRMED)).isEqualTo(spec.crowd().confirmed());
            assertThat(count(regs, RegistrationStatus.CANCELLED)).isEqualTo(spec.crowd().rejected());
        }
        assertThat(registrations.findByEventId(byTitle.get("Conférence Cybersécurité").getId())).isEmpty();
        assertThat(DemoEvents.all().stream().filter(s -> s.crowd().pending() >= 10)).hasSizeGreaterThanOrEqualTo(2);
    }

    @Test
    void onlyConfirmedRegistrationsHaveATicketAndEveryRegistrationHasItsAnswers() {
        seed();

        registrations.findAll().forEach(registration -> {
            boolean ticket = tickets.findByRegistrationId(registration.getId()).isPresent();
            assertThat(ticket).isEqualTo(registration.getStatus() == RegistrationStatus.CONFIRMED);
            long questionCount = questions.findAll().stream()
                    .filter(q -> q.getEvent().getId().equals(registration.getEvent().getId())).count();
            assertThat(answers.findByRegistrationId(registration.getId())).hasSize((int) questionCount);
        });
    }

    @Test
    void registrationsAreSpreadOverTimeAndNeverAfterTheEventStarted() {
        seed();
        LocalDateTime now = clock.now();

        List<EventRegistration> all = registrations.findAll();
        assertThat(all).allSatisfy(registration -> {
            assertThat(registration.getRegisteredAt()).isBefore(now);
            assertThat(registration.getRegisteredAt()).isBefore(registration.getEvent().getStartsAt());
        });
        assertThat(all.stream().map(r -> r.getRegisteredAt().toLocalDate()).distinct().count())
                .isGreaterThan(10);
    }

    @Test
    void checkInsExistOnlyForConfirmedRegistrationsOfLiveAndPastEventsAndAreConsistent() {
        seed();
        LocalDateTime now = clock.now();

        List<EventRegistration> checkedIn = registrations.findAll().stream()
                .filter(r -> r.getCheckedInAt() != null).toList();
        assertThat(checkedIn).isNotEmpty().allSatisfy(registration -> {
            assertThat(registration.getStatus()).isEqualTo(RegistrationStatus.CONFIRMED);
            assertThat(registration.getEvent().getStartsAt()).isBefore(now);
            assertThat(registration.getCheckedInAt()).isBefore(now);
            assertThat(checkIns.findByTicketId(tickets.findByRegistrationId(registration.getId()).orElseThrow().getId()))
                    .isPresent();
        });
        // Same number of CheckIn rows as registrations flagged as checked in.
        assertThat(checkIns.count()).isEqualTo(checkedIn.size());
    }

    @Test
    void aSecondRunAddsNothing() {
        seed();
        long[] before = counts();

        assertThat(seedService.seedIfAbsent()).isFalse();
        entityManager.flush();
        entityManager.clear();

        assertThat(counts()).containsExactly(before);
        assertThat(companies.findAll()).hasSize(4);
    }

    @Test
    void existingDataIsKeptAndTheDemoIsAddedAlongsideIt() {
        Company legacy = new Company();
        legacy.setName("Existing Company");
        legacy.setEmail("existing@company.test");
        companies.save(legacy);
        Admin admin = new Admin();
        admin.setFirstName("Admin");
        admin.setLastName("Eventina");
        admin.setEmail("admin@test.com");
        admin.setPassword("legacy-hash");
        admin.setCompany(legacy);
        users.save(admin);
        entityManager.flush();

        seed();

        assertThat(companies.findAll()).hasSize(5);
        assertThat(users.findByEmailIgnoreCase("admin@test.com").orElseThrow().getPassword()).isEqualTo("legacy-hash");
        assertThat(accountsReader.read()).anyMatch(a -> a.email().equals("admin@test.com"));
    }

    @Test
    void noEmailIsSentWhileSeeding() {
        seed();

        verifyNoInteractions(emailSender);
    }

    @Test
    void accountsReportListsEveryDemoAccountWithANote() {
        seed();

        List<DemoAccount> accounts = accountsReader.read();

        assertThat(accounts.stream().filter(a -> a.role().equals("ADMIN"))).hasSize(4);
        assertThat(accounts.stream().filter(a -> a.role().equals("MANAGER"))).hasSize(6);
        assertThat(accounts.stream().filter(a -> a.role().equals("ORGANIZER"))).hasSize(10);
        assertThat(accounts.stream().filter(a -> a.role().equals("PARTICIPANT"))).hasSize(40);
        assertThat(accounts).allSatisfy(account -> {
            assertThat(account.password()).isEqualTo(DemoConstants.PASSWORD);
            assertThat(account.notes()).isNotBlank();
        });
        assertThat(accounts.stream().map(DemoAccount::email).distinct().count()).isEqualTo(accounts.size());
        assertThat(DemoAccountsCsvWriter.toCsv(accounts)).contains("company,company_category,role,full_name");
    }

    @Test
    void liveEventsAreRecognisedAsLiveInTheReport() {
        seed();

        long live = DemoEvents.all().stream().filter(s -> s.timing().state() == TimeState.LIVE).count();
        assertThat(accountsReader.read().stream().filter(a -> a.role().equals("MANAGER")
                && a.notes().contains("LIVE event")).count()).isGreaterThanOrEqualTo(live - 1);
    }

    private long count(List<EventRegistration> regs, RegistrationStatus status) {
        return regs.stream().filter(r -> r.getStatus() == status).count();
    }

    private long[] counts() {
        return new long[] {
            companies.count(), users.count(), events.count(), scheduleItems.count(), questions.count(),
            answers.count(), registrations.count(), tickets.count(), checkIns.count()
        };
    }
}
