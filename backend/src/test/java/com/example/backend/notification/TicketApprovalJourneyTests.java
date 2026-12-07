package com.example.backend.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.answer.AnswerRepository;
import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.*;
import com.example.backend.question.*;
import com.example.backend.registration.*;
import com.example.backend.ticket.*;
import com.example.backend.user.*;

@SpringBootTest(properties = {
    "eventina.email.enabled=true",
    "eventina.cors.allowed-origins=http://localhost:3100",
    "spring.datasource.url=jdbc:h2:mem:ticket-journey;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000"
})
@AutoConfigureMockMvc
@WithMockUser(username = "organizer@example.test", roles = "ORGANIZER")
class TicketApprovalJourneyTests {
    @Autowired RegistrationService service;
    @Autowired RegistrationRepository registrations;
    @Autowired TicketRepository tickets;
    @Autowired AcceptanceEmailRepository outbox;
    @Autowired AcceptanceEmailWorker worker;
    @Autowired EventRepository events;
    @Autowired UserRepository users;
    @Autowired CompanyRepository companies;
    @Autowired QuestionRepository questions;
    @Autowired AnswerRepository answers;
    @Autowired PlatformTransactionManager transactionManager;
    @Autowired MockMvc mvc;
    @MockitoBean AcceptanceEmailSender sender;
    Event event;
    Participant participant;
    EventRegistration registration;

    @BeforeEach
    void setUp() {
        reset(sender);
        outbox.deleteAll(); answers.deleteAll(); tickets.deleteAll(); registrations.deleteAll();
        questions.deleteAll(); events.deleteAll(); users.deleteAll();
        companies.deleteAll();
        Company company = new Company();
        company.setName("Journey test company");
        companies.saveAndFlush(company);
        event = new Event();
        event.setCompany(company);
        event.setTitle("QA event"); event.setDescription("Integration verification");
        event.setCategorie("Technology"); event.setLocation("Tunis"); event.setCapacity(100);
        event.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 30));
        event.setEndsAt(event.getStartsAt().plusHours(2));
        events.saveAndFlush(event);
        participant = new Participant();
        participant.setFirstName("Amira"); participant.setLastName("QA");
        participant.setEmail("participant@example.test"); participant.setPassword("unused-test-password");
        users.saveAndFlush(participant);
        registration = service.register(event.getId(), participant.getId());
    }

    @Test
    void joinAnswersApprovalPersistenceEmailAndRetrievalWorkTogether() throws Exception {
        assertThat(registration.getStatus()).isEqualTo(EventRegistration.RegistrationStatus.PENDING);
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
        Question question = new Question();
        question.setContent("Why attend?"); question.setType(Question.QuestionType.EVENT_SPECIFIC);
        question.setEvent(event); questions.saveAndFlush(question);
        mvc.perform(post("/api/answers/registration/{id}", registration.getId())
                .with(jwt().jwt(token -> token.subject(participant.getEmail()))
                    .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content("[{\"questionId\":" + question.getId() + ",\"content\":\"To learn\"}]"))
            .andExpect(status().isCreated());
        assertThat(answers.findByRegistrationId(registration.getId())).hasSize(1);
        // MockMvc clears the request SecurityContext; subsequent service calls need staff authentication.
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            "organizer@example.test", "unused", List.of(new SimpleGrantedAuthority("ROLE_ORGANIZER"))));
        TicketResponse first = service.approve(registration.getId());
        assertThat(service.approve(registration.getId())).isEqualTo(first);
        assertThat(tickets.count()).isEqualTo(1); assertThat(outbox.count()).isEqualTo(1);
        verifyNoInteractions(sender);
        doAnswer(invocation -> {
            assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
                .isEqualTo(EventRegistration.RegistrationStatus.CONFIRMED);
            assertThat(tickets.findById(first.id())).isPresent();
            return null;
        }).when(sender).send(any());
        worker.dispatchDueEmails(); worker.dispatchDueEmails();
        verify(sender, times(1)).send(any());
        assertThat(outbox.findById(first.id()).orElseThrow().getStatus()).isEqualTo(AcceptanceEmailDelivery.Status.SENT);
        mvc.perform(get(first.ticketPath()).with(jwt().jwt(token -> token.subject(participant.getEmail()))))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.qrToken").value(first.qrToken()))
            .andExpect(jsonPath("$.participant.password").doesNotExist());
    }

    @Test
    void rollbackRemovesApprovalTicketAndNotification() {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            service.approve(registration.getId()); status.setRollbackOnly();
        });
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(EventRegistration.RegistrationStatus.PENDING);
        worker.dispatchDueEmails(); verifyNoInteractions(sender);
    }

    @Test
    void smtpFailureRetainsApprovalAndRetrySendsWithoutIssuingAnotherTicket() {
        TicketResponse ticket = service.approve(registration.getId());
        doThrow(new MailSendException("SMTP unavailable")).when(sender).send(any());
        worker.dispatchDueEmails();
        assertThat(outbox.findById(ticket.id()).orElseThrow().getStatus()).isEqualTo(AcceptanceEmailDelivery.Status.FAILED);
        assertThat(service.approve(registration.getId()).id()).isEqualTo(ticket.id());
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(EventRegistration.RegistrationStatus.CONFIRMED);
        new TransactionTemplate(transactionManager).executeWithoutResult(status ->
            outbox.findForUpdate(ticket.id()).orElseThrow().markFailed(java.time.Instant.now().minusSeconds(1)));
        doNothing().when(sender).send(any()); worker.dispatchDueEmails();
        assertThat(outbox.findById(ticket.id()).orElseThrow().getStatus()).isEqualTo(AcceptanceEmailDelivery.Status.SENT);
        verify(sender, times(2)).send(any()); assertThat(tickets.count()).isEqualTo(1);
    }

    @Test
    void concurrentApprovalsCreateExactlyOneTicketAndOutboxRow() throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> approveConcurrently(start));
            var second = executor.submit(() -> approveConcurrently(start));
            start.countDown();
            assertThat(first.get(15, TimeUnit.SECONDS)).isEqualTo(second.get(15, TimeUnit.SECONDS));
        }
        assertThat(tickets.count()).isEqualTo(1); assertThat(outbox.count()).isEqualTo(1);
        worker.dispatchDueEmails(); verify(sender, times(1)).send(any());
    }

    private TicketResponse approveConcurrently(CountDownLatch start) throws Exception {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            "organizer@example.test", "unused", List.of(new SimpleGrantedAuthority("ROLE_ORGANIZER"))));
        try { assertThat(start.await(5, TimeUnit.SECONDS)).isTrue(); return service.approve(registration.getId()); }
        finally { SecurityContextHolder.clearContext(); }
    }

    @Test
    void rejectedRegistrationCannotIssueTicketOrNotification() throws Exception {
        registration.setStatus(EventRegistration.RegistrationStatus.CANCELLED);
        registrations.saveAndFlush(registration);
        mvc.perform(post("/api/registrations/{id}/approve", registration.getId())).andExpect(status().isConflict());
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero(); verifyNoInteractions(sender);
    }

    @Test
    void participantCannotCreateOrEditAnotherParticipantsRegistration() throws Exception {
        mvc.perform(post("/api/registrations").param("eventId", event.getId().toString())
            .param("userId", participant.getId().toString())
            .with(jwt().jwt(token -> token.subject("someone-else@example.test"))))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/answers/registration/{id}", registration.getId())
            .with(jwt().jwt(token -> token.subject("someone-else@example.test")))
            .contentType(MediaType.APPLICATION_JSON).content("[]"))
            .andExpect(status().isForbidden());
        assertThat(answers.count()).isZero(); assertThat(registrations.count()).isEqualTo(1);
    }

    @Test
    void duplicateRegistrationStillReturnsConflictWithoutCreatingTicket() throws Exception {
        mvc.perform(post("/api/registrations").param("eventId", event.getId().toString())
            .param("userId", participant.getId().toString()))
            .andExpect(status().isConflict());
        assertThat(registrations.count()).isEqualTo(1); assertThat(tickets.count()).isZero();
    }

    @Test
    void ownerCanCreatePendingRegistrationThroughExistingApi() throws Exception {
        Participant another = new Participant();
        another.setFirstName("Another"); another.setLastName("Participant");
        another.setEmail("another@example.test"); another.setPassword("unused");
        users.saveAndFlush(another);
        mvc.perform(post("/api/registrations").param("eventId", event.getId().toString())
            .param("userId", another.getId().toString())
            .with(jwt().jwt(token -> token.subject(another.getEmail()))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"))
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.registeredAt").isString())
            .andExpect(jsonPath("$.event.id").value(event.getId()))
            .andExpect(jsonPath("$.event.title").value(event.getTitle()))
            .andExpect(jsonPath("$.event.companyId").value(event.getCompany().getId()))
            .andExpect(jsonPath("$.event.company").doesNotExist())
            .andExpect(jsonPath("$.user.id").value(another.getId()))
            .andExpect(jsonPath("$.user.role").value("PARTICIPANT"))
            .andExpect(jsonPath("$.user.password").doesNotExist())
            .andExpect(jsonPath("$.participant.id").value(another.getId()))
            .andExpect(jsonPath("$.participant.password").doesNotExist())
            .andExpect(jsonPath("$.participant.registrations").doesNotExist());
        assertThat(registrations.count()).isEqualTo(2); assertThat(tickets.count()).isZero();
        EventRegistration saved = registrations.findByEventIdAndUserId(event.getId(), another.getId()).orElseThrow();
        assertThat(saved.getUser().getId()).isEqualTo(another.getId());
        assertThat(saved.getParticipant().getId()).isEqualTo(another.getId());
    }

    @ParameterizedTest
    @ValueSource(strings = {"ADMIN", "MANAGER", "ORGANIZER"})
    void staffAccountsCannotBeRegisteredAsParticipants(String role) throws Exception {
        User staff = switch (role) {
            case "ADMIN" -> new Admin();
            case "MANAGER" -> new Manager();
            case "ORGANIZER" -> new Organizer();
            default -> throw new IllegalArgumentException("Unexpected test role: " + role);
        };
        staff.setFirstName("Staff"); staff.setLastName("Account");
        staff.setEmail(role.toLowerCase(java.util.Locale.ROOT) + "@example.test");
        staff.setPassword("unused");
        users.saveAndFlush(staff);

        mvc.perform(post("/api/registrations").param("eventId", event.getId().toString())
            .param("userId", staff.getId().toString()))
            .andExpect(status().isBadRequest());
        assertThat(registrations.count()).isEqualTo(1);
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
    }

    @Test
    void currentUserIncludesAccountStateUsedByFrontendRedirects() throws Exception {
        mvc.perform(get("/api/auth/me")
                .with(jwt().jwt(token -> token.subject(participant.getEmail()))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(true))
            .andExpect(jsonPath("$.emailVerified").value(false))
            .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void ownerCanRegisterUsingOnlyAuthenticatedIdentity() throws Exception {
        Participant another = new Participant();
        another.setFirstName("New"); another.setLastName("Participant");
        another.setEmail("jwt-participant@example.test"); another.setPassword("unused");
        users.saveAndFlush(another);

        mvc.perform(post("/api/registrations").param("eventId", event.getId().toString())
            .with(jwt().jwt(token -> token.subject(another.getEmail()))
                .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("PENDING"))
            .andExpect(jsonPath("$.user.id").value(another.getId()))
            .andExpect(jsonPath("$.participant.id").value(another.getId()))
            .andExpect(jsonPath("$.user.password").doesNotExist());
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
    }

    @Test
    void eventParticipantsUseTheFlatResponseExpectedByTheParticipantsPage() throws Exception {
        mvc.perform(get("/api/registrations/event/{eventId}", event.getId()))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$[0].id").value(registration.getId()))
            .andExpect(jsonPath("$[0].firstName").value(participant.getFirstName()))
            .andExpect(jsonPath("$[0].email").value(participant.getEmail()))
            .andExpect(jsonPath("$[0].status").value("PENDING"))
            .andExpect(jsonPath("$[0].password").doesNotExist());
    }

    @Test
    void staffCanDeclinePendingRegistrationWithoutIssuingTicketOrLeakingPassword() throws Exception {
        mvc.perform(post("/api/registrations/{id}/decline", registration.getId()))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.status").value("CANCELLED"))
            .andExpect(jsonPath("$.user.password").doesNotExist())
            .andExpect(jsonPath("$.participant.password").doesNotExist());
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(EventRegistration.RegistrationStatus.CANCELLED);
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"approve", "decline"})
    void participantsCannotMakeRegistrationDecisions(String decision) throws Exception {
        mvc.perform(post("/api/registrations/{id}/{decision}", registration.getId(), decision)
            .with(jwt().jwt(token -> token.subject(participant.getEmail()))
                .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))))
            .andExpect(status().isForbidden());
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(EventRegistration.RegistrationStatus.PENDING);
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
    }

    @Test
    void answersCannotReferenceAnotherEventsQuestions() throws Exception {
        Event another = new Event();
        another.setCompany(event.getCompany());
        another.setTitle("Other event"); another.setDescription("Other description");
        another.setCategorie("Technology"); another.setLocation("Tunis"); another.setCapacity(20);
        another.setStartsAt(event.getStartsAt()); another.setEndsAt(event.getEndsAt()); events.saveAndFlush(another);
        Question question = new Question(); question.setContent("Other event question");
        question.setType(Question.QuestionType.EVENT_SPECIFIC); question.setEvent(another); questions.saveAndFlush(question);
        mvc.perform(post("/api/answers/registration/{id}", registration.getId())
            .with(jwt().jwt(token -> token.subject(participant.getEmail())))
            .contentType(MediaType.APPLICATION_JSON)
            .content("[{\"questionId\":" + question.getId() + ",\"content\":\"Invalid\"}]"))
            .andExpect(status().isBadRequest());
        assertThat(answers.count()).isZero();
    }

    @Test
    void failedOutboxValidationRollsBackRealApproval() {
        event.setLocation(""); events.saveAndFlush(event);
        assertThatThrownBy(() -> service.approve(registration.getId())).isInstanceOf(IllegalArgumentException.class);
        assertThat(tickets.count()).isZero(); assertThat(outbox.count()).isZero();
        assertThat(registrations.findById(registration.getId()).orElseThrow().getStatus())
            .isEqualTo(EventRegistration.RegistrationStatus.PENDING);
    }

    @Test
    void configuredFrontendOriginCanPreflightApproval() throws Exception {
        mvc.perform(options("/api/registrations/{id}/approve", registration.getId())
            .header("Origin", "http://localhost:3100")
            .header("Access-Control-Request-Method", "POST")
            .header("Access-Control-Request-Headers", "authorization"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3100"));
    }

    @Test
    void unknownFrontendOriginsAreDenied() throws Exception {
        mvc.perform(options("/api/registrations/{id}/approve", registration.getId())
            .header("Origin", "https://untrusted.example")
            .header("Access-Control-Request-Method", "POST"))
            .andExpect(status().isForbidden());
    }
}
