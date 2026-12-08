package com.example.backend.ticket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.notification.TicketEmailSender;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.registration.RegistrationService;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.Participant;
import com.example.backend.user.UserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TicketIntegrationTests.Config.class)
@WithMockUser(username = "organizer@example.com", roles = "ORGANIZER")
class TicketIntegrationTests {

    @Autowired RegistrationService registrationService;
    @Autowired TicketService ticketService;
    @Autowired TicketRepository tickets;
    @Autowired RegistrationRepository registrations;
    @Autowired EventRepository events;
    @Autowired UserRepository users;
    @Autowired CompanyRepository companies;
    @Autowired PlatformTransactionManager transactionManager;
    @Autowired MockMvc mvc;
    @Autowired CommitListener listener;
    @MockitoBean TicketEmailSender emailSender;

    private EventRegistration registration;

    @BeforeEach
    void setUp() {
        listener.reject = false;
        listener.received.clear();
        tickets.deleteAll();
        registrations.deleteAll();
        events.deleteAll();
        users.deleteAll();
        companies.deleteAll();

        Company company = new Company();
        company.setName("Ticket test company");
        companies.saveAndFlush(company);

        Organizer organizer = new Organizer();
        organizer.setCompany(company);
        staff(organizer, "organizer@example.com");
        Manager manager = new Manager();
        manager.setCompany(company);
        staff(manager, "manager@example.com");
        Admin admin = new Admin();
        admin.setCompany(company);
        staff(admin, "admin@example.com");

        Event event = new Event();
        event.setCompany(company);
        event.setTitle("Eventina meetup");
        event.setDescription("A community event");
        event.setCategorie("Technology");
        event.setLocation("Tunis");
        event.setStartsAt(LocalDateTime.of(2026, 12, 1, 9, 0));
        event.setEndsAt(event.getStartsAt().plusHours(8));
        event.setCapacity(100);
        event.setManager(manager);
        event.addOrganizer(organizer);
        events.saveAndFlush(event);

        Participant user = new Participant();
        user.setFirstName("Sam");
        user.setLastName("Example");
        user.setEmail("sam@example.com");
        user.setPassword("unused-test-password");
        users.saveAndFlush(user);

        registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(user);
        registration.setParticipant(user);
        registrations.saveAndFlush(registration);
    }

    @Test
    void approvalConfirmsRegistrationAndSavesTicketWithIntegrationDetails() {
        TicketResponse result = registrationService.approve(registration.getId());

        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(RegistrationStatus.CONFIRMED);
        assertThat(tickets.count()).isEqualTo(1);
        assertThat(result.id()).isNotNull();
        assertThat(result.registrationId()).isEqualTo(registration.getId());
        assertThat(result.registrationStatus()).isEqualTo(RegistrationStatus.CONFIRMED);
        assertThat(result.accessToken()).matches("[A-Za-z0-9_-]{43}");
        assertThat(result.qrToken()).matches("[A-Za-z0-9_-]{43}").isNotEqualTo(result.accessToken());
        assertThat(result.ticketPath()).isEqualTo("/api/tickets/" + result.accessToken());
        assertThat(result.issuedAt()).isNotNull();
        assertThat(result.participant().email()).isEqualTo("sam@example.com");
        assertThat(result.participant().firstName()).isEqualTo("Sam");
        assertThat(result.event().title()).isEqualTo("Eventina meetup");
        assertThat(result.event().startsAt()).isEqualTo(registration.getEvent().getStartsAt());
        assertThat(result.event().location()).isEqualTo("Tunis");

        assertThat(listener.received).containsExactly(new TicketIssuedEvent(
            result.id(), "sam@example.com", "Sam Example", "Eventina meetup",
            registration.getEvent().getStartsAt(), "Tunis", result.accessToken()));
        assertThat(listener.received.getFirst().toString())
            .doesNotContain("sam@example.com", result.accessToken(), "Sam Example");
    }

    @Test
    void repeatedApprovalReturnsSameTicketWithoutPublishingAgain() {
        TicketResponse first = registrationService.approve(registration.getId());
        TicketResponse second = registrationService.approve(registration.getId());

        assertThat(second).isEqualTo(first);
        assertThat(tickets.count()).isEqualTo(1);
        assertThat(listener.received).hasSize(1);
    }

    @Test
    void concurrentApprovalsSerializeAndReturnSameTicket() throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> approveWhenReleased(start));
            var second = executor.submit(() -> approveWhenReleased(start));
            start.countDown();
            assertThat(first.get(15, TimeUnit.SECONDS)).isEqualTo(second.get(15, TimeUnit.SECONDS));
        }
        assertThat(tickets.count()).isEqualTo(1);
        assertThat(listener.received).hasSize(1);
    }

    private TicketResponse approveWhenReleased(CountDownLatch start) throws InterruptedException {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(
            "organizer@example.com", "unused", List.of(new SimpleGrantedAuthority("ROLE_ORGANIZER"))));
        SecurityContextHolder.setContext(context);
        try {
            if (!start.await(5, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Concurrent approval did not start");
            }
            return registrationService.approve(registration.getId());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @ParameterizedTest
    @EnumSource(value = RegistrationStatus.class, names = {"PENDING", "CANCELLED"})
    void unconfirmedRegistrationCannotReceiveTicket(RegistrationStatus state) {
        changeStatus(state);
        assertThatThrownBy(() -> ticketService.issueForConfirmedRegistration(registration.getId()))
            .isInstanceOfSatisfying(ResponseStatusException.class,
                error -> assertThat(error.getStatusCode().value()).isEqualTo(409));
        assertThat(tickets.count()).isZero();
        assertThat(listener.received).isEmpty();
    }

    @Test
    void confirmedRegistrationWithoutTicketCanReceiveOne() {
        changeStatus(RegistrationStatus.CONFIRMED);
        assertThat(registrationService.approve(registration.getId()).id()).isNotNull();
        assertThat(tickets.count()).isEqualTo(1);
    }

    @Test
    void cancelledRegistrationCannotBeApproved() throws Exception {
        changeStatus(RegistrationStatus.CANCELLED);
        mvc.perform(post("/api/registrations/{id}/approve", registration.getId()))
            .andExpect(status().isConflict());
        assertThat(tickets.count()).isZero();
        assertThat(listener.received).isEmpty();
    }

    @Test
    void unknownRegistrationReturnsNotFound() throws Exception {
        mvc.perform(post("/api/registrations/{id}/approve", Long.MAX_VALUE))
            .andExpect(status().isNotFound());
    }

    @Test
    void approvalResponseContainsSafeDtoAndCannotBeCached() throws Exception {
        mvc.perform(post("/api/registrations/{id}/approve", registration.getId()))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.registrationStatus").value("CONFIRMED"))
            .andExpect(jsonPath("$.accessToken").isString())
            .andExpect(jsonPath("$.qrToken").isString())
            .andExpect(jsonPath("$.participant.email").value("sam@example.com"))
            .andExpect(jsonPath("$.participant.password").doesNotExist())
            .andExpect(jsonPath("$.participant.role").doesNotExist());
    }

    @Test
    void ticketOwnerCanRetrieveUsingJwtSubject() throws Exception {
        TicketResponse ticket = registrationService.approve(registration.getId());
        mvc.perform(get(ticket.ticketPath()).with(jwt().jwt(token -> token.subject("sam@example.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.id").value(ticket.id()))
            .andExpect(jsonPath("$.qrToken").value(ticket.qrToken()));
    }

    @ParameterizedTest
    @ValueSource(strings = {"organizer:ORGANIZER", "admin:ADMIN", "manager:MANAGER"})
    void authorizedStaffCanApproveAndRetrieve(String account) throws Exception {
        String[] parts = account.split(":");

        mvc.perform(post("/api/registrations/{id}/approve", registration.getId())
                .with(as(parts[0], parts[1])))
            .andExpect(status().isOk());
        String token = tickets.findByRegistrationId(registration.getId()).orElseThrow().getAccessToken();
        mvc.perform(get("/api/tickets/{token}", token)
                .with(as(parts[0], parts[1])))
            .andExpect(status().isOk());
    }

    @Test
    void participantsCannotApprove() throws Exception {
        mvc.perform(post("/api/registrations/{id}/approve", registration.getId())
                .with(as("sam", "PARTICIPANT")))
            .andExpect(status().isForbidden());
        assertThat(tickets.count()).isZero();
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(RegistrationStatus.PENDING);
    }

    @Test
    void managerOfAnotherEventCannotApproveOrRetrieveTickets() throws Exception {
        Manager outsider = new Manager();
        outsider.setCompany(registration.getEvent().getCompany());
        staff(outsider, "other-manager@example.com");

        mvc.perform(post("/api/registrations/{id}/approve", registration.getId())
                .with(as("other-manager", "MANAGER")))
            .andExpect(status().isForbidden());
        assertThat(tickets.count()).isZero();
    }

    @Test
    void staffOfAnotherCompanyCannotRetrieveTheTicket() throws Exception {
        TicketResponse ticket = registrationService.approve(registration.getId());
        Company other = new Company();
        other.setName("Other company");
        companies.saveAndFlush(other);
        Admin outsider = new Admin();
        outsider.setCompany(other);
        staff(outsider, "other-admin@example.com");

        mvc.perform(get(ticket.ticketPath()).with(as("other-admin", "ADMIN")))
            .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(username = "other@example.com", roles = "PARTICIPANT")
    void otherParticipantCannotRetrieveTicketEvenWithAccessToken() throws Exception {
        changeStatus(RegistrationStatus.CONFIRMED);
        Ticket ticket = tickets.saveAndFlush(new Ticket(registration, "a".repeat(43), "q".repeat(43)));
        mvc.perform(get("/api/tickets/{token}", ticket.getAccessToken()))
            .andExpect(status().isNotFound());
    }

    @Test
    @WithAnonymousUser
    void anonymousRequestsRequireAuthentication() throws Exception {
        mvc.perform(get("/api/tickets/{token}", "unknown")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/registrations/{id}/approve", registration.getId()))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void unknownTokenAndQrTokenCannotRetrieveTicket() throws Exception {
        TicketResponse ticket = registrationService.approve(registration.getId());
        mvc.perform(get("/api/tickets/unknown")).andExpect(status().isNotFound());
        mvc.perform(get("/api/tickets/{token}", ticket.qrToken())).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @EnumSource(value = RegistrationStatus.class, names = {"PENDING", "CANCELLED"})
    void statusChangeInvalidatesExistingTicket(RegistrationStatus state) throws Exception {
        TicketResponse ticket = registrationService.approve(registration.getId());
        changeStatus(state);
        mvc.perform(get(ticket.ticketPath())).andExpect(status().isNotFound());
        assertThat(tickets.count()).isEqualTo(1);
    }

    @Test
    void failedOutboxListenerRollsBackTicketAndApproval() {
        listener.reject = true;
        assertThatThrownBy(() -> registrationService.approve(registration.getId()))
            .isInstanceOf(IllegalStateException.class).hasMessage("Simulated outbox failure");
        assertThat(tickets.count()).isZero();
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(RegistrationStatus.PENDING);
    }

    @Test
    void outerTransactionRollbackRemovesTicketAndApproval() {
        var transaction = new TransactionTemplate(transactionManager);
        transaction.executeWithoutResult(status -> {
            registrationService.approve(registration.getId());
            status.setRollbackOnly();
        });
        assertThat(tickets.count()).isZero();
        assertThat(listener.received).isEmpty();
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(RegistrationStatus.PENDING);
    }

    @Test
    void databaseRejectsDuplicateRegistrationTicket() {
        registrationService.approve(registration.getId());
        assertThatThrownBy(() -> tickets.saveAndFlush(
            new Ticket(registration, "x".repeat(43), "y".repeat(43))))
            .isInstanceOf(DataIntegrityViolationException.class);
        assertThat(tickets.count()).isEqualTo(1);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void databaseRejectsDuplicateTokens(boolean duplicateAccess) {
        TicketResponse original = registrationService.approve(registration.getId());
        Participant anotherUser = new Participant();
        anotherUser.setFirstName("Another");
        anotherUser.setLastName("Participant");
        anotherUser.setEmail("another@example.com");
        anotherUser.setPassword("unused");
        users.saveAndFlush(anotherUser);
        EventRegistration another = new EventRegistration();
        another.setEvent(registration.getEvent());
        another.setUser(anotherUser);
        another.setParticipant(anotherUser);
        another.setStatus(RegistrationStatus.CONFIRMED);
        registrations.saveAndFlush(another);

        String access = duplicateAccess ? original.accessToken() : "x".repeat(43);
        String qr = duplicateAccess ? "y".repeat(43) : original.qrToken();
        assertThatThrownBy(() -> tickets.saveAndFlush(new Ticket(another, access, qr)))
            .isInstanceOf(DataIntegrityViolationException.class);
        assertThat(tickets.count()).isEqualTo(1);
    }

    private void changeStatus(RegistrationStatus state) {
        registration.setStatus(state);
        registrations.saveAndFlush(registration);
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor as(
            String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.com"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private void staff(com.example.backend.user.User user, String email) {
        user.setFirstName("Staff");
        user.setLastName("Member");
        user.setEmail(email);
        user.setPassword("unused-test-password");
        users.saveAndFlush(user);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Config {
        @Bean
        CommitListener ticketCommitListener() {
            return new CommitListener();
        }
    }

    static class CommitListener {
        final List<TicketIssuedEvent> received = new CopyOnWriteArrayList<>();
        volatile boolean reject;

        @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
        public void beforeCommit(TicketIssuedEvent event) {
            if (reject) {
                throw new IllegalStateException("Simulated outbox failure");
            }
            received.add(event);
        }
    }
}
