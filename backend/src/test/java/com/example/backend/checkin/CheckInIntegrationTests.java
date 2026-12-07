package com.example.backend.checkin;

import static org.assertj.core.api.Assertions.*;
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
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.ticket.Ticket;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.ticket.TicketTokenGenerator;
import com.example.backend.user.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${eventina.checkin.test-url:jdbc:h2:mem:checkin-integration;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000}",
    "spring.datasource.driver-class-name=${eventina.checkin.test-driver:org.h2.Driver}",
    "spring.datasource.username=${eventina.checkin.test-user:sa}",
    "spring.datasource.password=",
    "spring.jpa.open-in-view=false"
})
@AutoConfigureMockMvc
@WithMockUser(username = "operator@eventina.test", roles = "ORGANIZER")
class CheckInIntegrationTests {
    @Autowired CheckInService service;
    @Autowired CheckInRepository checkIns;
    @Autowired TicketRepository tickets;
    @Autowired RegistrationRepository registrations;
    @Autowired EventRepository events;
    @Autowired UserRepository users;
    @Autowired CompanyRepository companies;
    @Autowired TicketTokenGenerator tokens;
    @Autowired PlatformTransactionManager transactionManager;
    @Autowired MockMvc mvc;

    Event event;
    Event otherEvent;
    Organizer operator;
    Ticket ticket;
    Company company;

    @BeforeEach
    void setUp() {
        checkIns.deleteAll();
        tickets.deleteAll();
        registrations.deleteAll();
        events.deleteAll();
        users.deleteAll();
        companies.deleteAll();
        company = new Company();
        company.setName("Check-in isolated tests");
        companies.saveAndFlush(company);
        operator = user(new Organizer(), "operator@eventina.test", "Alex", "Organizer");
        operator.setCompany(company);
        users.saveAndFlush(operator);
        event = event("Main event");
        otherEvent = event("Other event");
        Participant participant = user(new Participant(), "sam@eventina.test", "Sam", "Example");
        ticket = ticket(event, participant, RegistrationStatus.CONFIRMED);
    }

    private <T extends User> T user(T user, String email, String firstName, String lastName) {
        user.setEmail(email);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setPassword("unused-test-password");
        return users.saveAndFlush(user);
    }

    private Event event(String title) {
        Event value = new Event();
        value.setTitle(title);
        value.setCompany(company);
        value.setDescription("Isolated check-in fixture");
        value.setCategorie("Technology");
        value.setLocation("Tunis");
        value.setCapacity(100);
        value.setStartsAt(LocalDateTime.of(2026, 12, 5, 10, 0));
        value.setEndsAt(value.getStartsAt().plusHours(4));
        value.setStatus(Event.EventStatus.PUBLISHED);
        value.setOrganizers(new java.util.ArrayList<>(List.of(operator)));
        return events.saveAndFlush(value);
    }

    private Ticket ticket(Event target, Participant participant, RegistrationStatus status) {
        EventRegistration registration = new EventRegistration();
        registration.setEvent(target);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registration.setStatus(status);
        registrations.saveAndFlush(registration);
        return tickets.saveAndFlush(new Ticket(registration, tokens.generate(), tokens.generate()));
    }

    private void setRegistrationStatus(RegistrationStatus status) {
        var registration = registrations.findById(ticket.getRegistration().getId()).orElseThrow();
        registration.setStatus(status);
        registrations.saveAndFlush(registration);
    }

    private CheckInRequest request(CheckInMethod method) { return new CheckInRequest(ticket.getQrToken(), method); }

    private ResultActions postCode(String suffix, Long eventId, String code, String method) throws Exception {
        return mvc.perform(post("/api/events/{id}/check-ins" + suffix, eventId)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"ticketCode\":\"" + code + "\",\"method\":\"" + method + "\"}"));
    }

    @Test
    void repeatedVerificationReturnsParticipantWithoutConsuming() throws Exception {
        for (int i = 0; i < 2; i++) {
            postCode("/verify", event.getId(), ticket.getQrToken(), "QR_SCAN")
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.participant.fullName").value("Sam Example"))
                .andExpect(jsonPath("$.participant.email").value("sam@eventina.test"))
                .andExpect(jsonPath("$.registrationStatus").value("CONFIRMED"))
                .andExpect(jsonPath("$.registeredAt").isNotEmpty())
                .andExpect(jsonPath("$.ticketStatus").value("VALID"))
                .andExpect(jsonPath("$.checkIn").isEmpty())
                .andExpect(jsonPath("$.qrToken").doesNotExist())
                .andExpect(jsonPath("$.accessToken").doesNotExist());
        }
        assertThat(checkIns.count()).isZero();
    }

    @ParameterizedTest
    @EnumSource(CheckInMethod.class)
    void successfulCheckInPersistsOperatorAndRejectsBothKindsOfDuplicate(CheckInMethod method) throws Exception {
        var result = service.confirm(event.getId(), request(method));
        assertThat(result.ticketStatus()).isEqualTo("CHECKED_IN");
        assertThat(result.checkIn().performedBy().id()).isEqualTo(operator.getId());
        assertThat(result.checkIn().method()).isEqualTo(method);
        assertThat(result.checkIn().checkedInAt()).isNotNull();
        // Every service call has a separate transaction/entity manager: this reloads committed state.
        assertThat(service.verify(event.getId(), request(CheckInMethod.QR_SCAN))).isEqualTo(result);
        for (CheckInMethod retry : CheckInMethod.values()) {
            postCode("", event.getId(), ticket.getQrToken(), retry.name()).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_CHECKED_IN"))
                .andExpect(jsonPath("$.checkIn.id").value(result.checkIn().id()))
                .andExpect(jsonPath("$.participant").doesNotExist());
        }
        assertThat(checkIns.count()).isEqualTo(1);
        assertThat(tickets.existsById(ticket.getId())).isTrue();
    }

    @Test
    void confirmationHttpContractReturnsCreated() throws Exception {
        postCode("", event.getId(), ticket.getQrToken(), "MANUAL_CODE")
            .andExpect(status().isCreated()).andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.ticketStatus").value("CHECKED_IN"))
            .andExpect(jsonPath("$.checkIn.method").value("MANUAL_CODE"));
    }

    @Test
    void simultaneousCheckInsHaveExactlyOneWinner() throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> concurrentConfirm(start, CheckInMethod.QR_SCAN));
            var second = executor.submit(() -> concurrentConfirm(start, CheckInMethod.MANUAL_CODE));
            start.countDown();
            assertThat(List.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS)))
                .containsExactlyInAnyOrder("CREATED", "ALREADY_CHECKED_IN");
        }
        assertThat(checkIns.count()).isEqualTo(1);
    }

    private String concurrentConfirm(CountDownLatch start, CheckInMethod method) throws Exception {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken("operator@eventina.test", "unused",
            List.of(new SimpleGrantedAuthority("ROLE_ORGANIZER"))));
        SecurityContextHolder.setContext(context);
        try {
            if (!start.await(5, TimeUnit.SECONDS)) throw new IllegalStateException("Timed out starting race");
            service.confirm(event.getId(), request(method));
            return "CREATED";
        } catch (CheckInException exception) {
            return exception.getCode();
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void databaseRejectsDuplicateAttendanceEvenOutsideService() {
        service.confirm(event.getId(), request(CheckInMethod.QR_SCAN));
        assertThatThrownBy(() -> checkIns.saveAndFlush(new CheckIn(ticket, operator, CheckInMethod.MANUAL_CODE)))
            .isInstanceOf(DataIntegrityViolationException.class);
        assertThat(checkIns.count()).isEqualTo(1);
    }

    @Test
    void rollbackDoesNotConsumeTicket() {
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        transaction.executeWithoutResult(state -> {
            service.confirm(event.getId(), request(CheckInMethod.QR_SCAN));
            state.setRollbackOnly();
        });
        assertThat(checkIns.count()).isZero();
        assertThat(service.confirm(event.getId(), request(CheckInMethod.MANUAL_CODE)).checkIn()).isNotNull();
    }

    @Test
    void rejectsWrongEventWithoutParticipantDetails() throws Exception {
        for (String suffix : List.of("/verify", "")) {
            postCode(suffix, otherEvent.getId(), ticket.getQrToken(), "QR_SCAN")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("WRONG_EVENT"))
                .andExpect(jsonPath("$.participant").doesNotExist());
        }
        assertThat(checkIns.count()).isZero();
    }

    @ParameterizedTest
    @EnumSource(value = RegistrationStatus.class, names = {"PENDING", "CANCELLED"})
    void rejectsIneligibleRegistrations(RegistrationStatus state) throws Exception {
        setRegistrationStatus(state);
        for (String suffix : List.of("/verify", "")) {
            postCode(suffix, event.getId(), ticket.getQrToken(), "QR_SCAN")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code")
                    .value(state == RegistrationStatus.CANCELLED ? "TICKET_REVOKED" : "REGISTRATION_NOT_APPROVED"));
        }
        assertThat(checkIns.count()).isZero();
    }

    @Test
    void confirmationRevalidatesAfterSuccessfulVerification() {
        assertThat(service.verify(event.getId(), request(CheckInMethod.QR_SCAN)).ticketStatus()).isEqualTo("VALID");
        setRegistrationStatus(RegistrationStatus.CANCELLED);
        assertThatThrownBy(() -> service.confirm(event.getId(), request(CheckInMethod.QR_SCAN)))
            .isInstanceOfSatisfying(CheckInException.class, e -> assertThat(e.getCode()).isEqualTo("TICKET_REVOKED"));
        assertThat(checkIns.count()).isZero();
    }

    @Test
    void cancelledEventRevokesUnusedTicket() throws Exception {
        event.setStatus(Event.EventStatus.CANCELLED);
        events.saveAndFlush(event);
        for (String suffix : List.of("/verify", "")) {
            postCode(suffix, event.getId(), ticket.getQrToken(), "QR_SCAN")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("TICKET_REVOKED"));
        }
        mvc.perform(get("/api/events/{id}/check-ins/stats", event.getId()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalEligibleParticipants").value(0));
    }

    @Test
    void unknownAndAccessTokensAreNotAdmissionCredentials() throws Exception {
        for (String code : List.of(tokens.generate(), ticket.getAccessToken())) {
            for (String suffix : List.of("/verify", "")) {
                postCode(suffix, event.getId(), code, "QR_SCAN")
                    .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("INVALID_TICKET"));
            }
        }
    }

    @Test
    void malformedInputsReturnSanitizedMachineReadableErrors() throws Exception {
        postCode("", event.getId(), "short", "QR_SCAN").andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        postCode("", event.getId(), ticket.getQrToken(), "OTHER").andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mvc.perform(post("/api/events/{id}/check-ins", event.getId())
            .contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mvc.perform(get("/api/events/{id}/check-ins?size=101", event.getId()))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mvc.perform(get("/api/events/{id}/check-ins?page=not-a-number", event.getId()))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        assertThat(request(CheckInMethod.QR_SCAN).toString()).doesNotContain(ticket.getQrToken());
    }

    @Test
    void unrelatedOrganizerCannotAccessAnyEndpointEvenWithValidTicket() throws Exception {
        Organizer outsider = user(new Organizer(), "outsider@eventina.test", "Other", "Organizer");
        var caller = jwt().jwt(j -> j.subject(outsider.getEmail()))
            .authorities(new SimpleGrantedAuthority("ROLE_ORGANIZER"));
        for (String suffix : List.of("/verify", "")) {
            mvc.perform(post("/api/events/{id}/check-ins" + suffix, event.getId()).with(caller)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"ticketCode\":\"" + ticket.getQrToken() + "\",\"method\":\"QR_SCAN\"}"))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.participant").doesNotExist());
        }
        for (String suffix : List.of("", "/stats")) {
            mvc.perform(get("/api/events/{id}/check-ins" + suffix, event.getId()).with(caller))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        }
    }

    @Test
    void administratorMustBelongToEventCompany() throws Exception {
        Admin admin = user(new Admin(), "admin@eventina.test", "Company", "Admin");
        admin.setCompany(company);
        users.saveAndFlush(admin);
        var caller = jwt().jwt(j -> j.subject("ADMIN@EVENTINA.TEST"))
            .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
        mvc.perform(get("/api/events/{id}/check-ins/stats", event.getId()).with(caller))
            .andExpect(status().isOk());
        Company other = new Company();
        other.setName("Unrelated company");
        companies.saveAndFlush(other);
        admin.setCompany(other);
        users.saveAndFlush(admin);
        mvc.perform(get("/api/events/{id}/check-ins/stats", event.getId()).with(caller))
            .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void participantForgedRoleUnknownUserAndInactiveUserAreRejected() throws Exception {
        for (String email : List.of("sam@eventina.test", "unknown@eventina.test")) {
            mvc.perform(get("/api/events/{id}/check-ins/stats", event.getId())
                .with(jwt().jwt(j -> j.subject(email)).authorities(new SimpleGrantedAuthority("ROLE_ORGANIZER"))))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        }
        operator.setActive(false);
        users.saveAndFlush(operator);
        mvc.perform(get("/api/events/{id}/check-ins/stats", event.getId()))
            .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    @org.springframework.security.test.context.support.WithAnonymousUser
    void unauthenticatedRequestsRequireJwt() throws Exception {
        mvc.perform(get("/api/events/{id}/check-ins/stats", event.getId())).andExpect(status().isUnauthorized());
        postCode("", event.getId(), ticket.getQrToken(), "QR_SCAN").andExpect(status().isUnauthorized());
    }

    @Test
    void emptyEventAndConfirmedRegistrationWithoutTicketAreNotEligible() {
        assertThat(service.stats(otherEvent.getId()).totalEligibleParticipants()).isZero();
        assertThat(service.stats(otherEvent.getId()).attendancePercentage()).isEqualByComparingTo("0");
        tickets.delete(ticket);
        assertThat(service.stats(event.getId()).totalEligibleParticipants()).isZero();
        assertThat(service.stats(event.getId()).remainingEligibleParticipants()).isZero();
    }

    @Test
    void confirmationRechecksEventAssignmentAndJwtRole() {
        service.verify(event.getId(), request(CheckInMethod.QR_SCAN));
        event.setOrganizers(new java.util.ArrayList<>());
        events.saveAndFlush(event);
        assertThatThrownBy(() -> service.confirm(event.getId(), request(CheckInMethod.QR_SCAN)))
            .isInstanceOfSatisfying(CheckInException.class, e -> assertThat(e.getCode()).isEqualTo("FORBIDDEN"));
        assertThat(checkIns.count()).isZero();
        event.setOrganizers(new java.util.ArrayList<>(List.of(operator)));
        events.saveAndFlush(event);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            operator.getEmail(), "unused", List.of(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))));
        assertThatThrownBy(() -> service.verify(event.getId(), request(CheckInMethod.QR_SCAN)))
            .isInstanceOfSatisfying(CheckInException.class, e -> assertThat(e.getCode()).isEqualTo("FORBIDDEN"));
    }

    @Test
    void missingEventAndInvalidEventIdHaveExplicitErrors() throws Exception {
        mvc.perform(get("/api/events/{id}/check-ins/stats", Long.MAX_VALUE))
            .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
        mvc.perform(get("/api/events/0/check-ins/stats"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }

    @Test
    void statsAndSearchAreEventScopedAndPreserveCancelledAttendance() throws Exception {
        Participant second = user(new Participant(), "other@eventina.test", "Other", "Participant");
        Ticket secondTicket = ticket(event, second, RegistrationStatus.CONFIRMED);
        ticket(otherEvent, user(new Participant(), "outside@eventina.test", "Outside", "Participant"), RegistrationStatus.CONFIRMED);
        ticket(event, user(new Participant(), "pending@eventina.test", "Pending", "Participant"), RegistrationStatus.PENDING);
        ticket(event, user(new Participant(), "cancelled@eventina.test", "Cancelled", "Participant"), RegistrationStatus.CANCELLED);
        assertThat(service.stats(event.getId()).totalEligibleParticipants()).isEqualTo(2);
        service.confirm(event.getId(), request(CheckInMethod.QR_SCAN));
        var stats = service.stats(event.getId());
        assertThat(stats.totalCheckedInParticipants()).isEqualTo(1);
        assertThat(stats.remainingEligibleParticipants()).isEqualTo(1);
        assertThat(stats.attendancePercentage()).isEqualByComparingTo("50.00");
        service.confirm(event.getId(), new CheckInRequest(secondTicket.getQrToken(), CheckInMethod.MANUAL_CODE));
        mvc.perform(get("/api/events/{id}/check-ins", event.getId())
                .param("search", "sAm ExAmPlE").param("size", "1"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
            .andExpect(jsonPath("$.content[0].participant.fullName").value("Sam Example"));
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            "operator@eventina.test", "unused", List.of(new SimpleGrantedAuthority("ROLE_ORGANIZER"))));
        assertThat(service.list(event.getId(), 0, 20, "%").totalElements()).isZero();
        assertThat(service.list(event.getId(), 0, 20, "_").totalElements()).isZero();
        assertThat(service.list(event.getId(), 0, 1, null).totalPages()).isEqualTo(2);
        assertThat(service.list(event.getId(), 9, 1, null).content()).isEmpty();
        assertThat(service.list(otherEvent.getId(), 0, 20, null).totalElements()).isZero();
        setRegistrationStatus(RegistrationStatus.CANCELLED);
        stats = service.stats(event.getId());
        assertThat(stats.totalEligibleParticipants()).isEqualTo(1);
        assertThat(stats.totalCheckedInParticipants()).isEqualTo(2);
        assertThat(stats.eligibleCheckedInParticipants()).isEqualTo(1);
        assertThat(stats.remainingEligibleParticipants()).isZero();
        assertThat(stats.attendancePercentage()).isEqualByComparingTo("100.00");
        assertThat(service.verify(event.getId(), request(CheckInMethod.QR_SCAN)).checkIn()).isNotNull();
        event.setStatus(Event.EventStatus.CANCELLED);
        events.saveAndFlush(event);
        assertThat(service.stats(event.getId()).totalCheckedInParticipants()).isEqualTo(2);
        assertThat(service.stats(event.getId()).attendancePercentage()).isEqualByComparingTo("0");
    }
}
