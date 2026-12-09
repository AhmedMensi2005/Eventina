package com.example.backend.registration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.ticket.Ticket;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.Participant;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:my-registrations;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class MyRegistrationsIntegrationTests {
    private static final String ME = "/api/registrations/me";

    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EventRepository events;
    @Autowired RegistrationRepository registrations;
    @Autowired TicketRepository tickets;

    private EventRegistration pending;
    private EventRegistration confirmedWithTicket;
    private EventRegistration confirmedWithoutTicket;
    private EventRegistration cancelled;

    @BeforeEach
    void setUp() {
        Company company = new Company();
        company.setName("Acme");
        companies.saveAndFlush(company);

        Admin admin = new Admin();
        admin.setCompany(company);
        account(admin, "admin");
        Participant sam = (Participant) account(new Participant(), "sam");
        Participant lea = (Participant) account(new Participant(), "lea");

        Event first = event(company, "First");
        Event second = event(company, "Second");
        Event third = event(company, "Third");
        Event fourth = event(company, "Fourth");

        pending = registration(first, sam, RegistrationStatus.PENDING);
        confirmedWithTicket = registration(second, sam, RegistrationStatus.CONFIRMED);
        confirmedWithoutTicket = registration(third, sam, RegistrationStatus.CONFIRMED);
        cancelled = registration(fourth, sam, RegistrationStatus.CANCELLED);
        // Someone else's registration, with a ticket, on an event Sam also registered for.
        EventRegistration other = registration(second, lea, RegistrationStatus.CONFIRMED);
        tickets.saveAndFlush(new Ticket(confirmedWithTicket, "sam-access-token", "sam-qr-token"));
        tickets.saveAndFlush(new Ticket(other, "lea-access-token", "lea-qr-token"));
        // A cancelled registration keeps an old ticket, which must not be shown.
        tickets.saveAndFlush(new Ticket(cancelled, "old-access-token", "old-qr-token"));
    }

    @Test
    void aParticipantSeesOnlyTheirOwnRegistrationsAndNoStore() throws Exception {
        String body = mvc.perform(get(ME).with(as("sam", "PARTICIPANT")))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.length()").value(4))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("lea", "lea-access-token", "admin@", "sam@example.test");
        assertThat(body).doesNotContain("manager", "organizers", "password", "qrToken", "old-access-token");
    }

    @Test
    void eachRegistrationCarriesItsStatusAndPublicEventData() throws Exception {
        mvc.perform(get(ME).with(as("sam", "PARTICIPANT")))
                .andExpect(jsonPath("$[?(@.id==" + pending.getId() + ")].status").value("PENDING"))
                .andExpect(jsonPath("$[?(@.id==" + pending.getId() + ")].event.title").value("First"))
                .andExpect(jsonPath("$[?(@.id==" + pending.getId() + ")].event.location").value("Tunis"))
                .andExpect(jsonPath("$[?(@.id==" + pending.getId() + ")].event.categorie").value("Technology"))
                .andExpect(jsonPath("$[?(@.id==" + cancelled.getId() + ")].status").value("CANCELLED"));
    }

    @Test
    void theTicketTokenIsOnlyForConfirmedRegistrationsThatHaveATicket() throws Exception {
        mvc.perform(get(ME).with(as("sam", "PARTICIPANT")))
                .andExpect(jsonPath("$[?(@.id==" + confirmedWithTicket.getId() + ")].ticketAccessToken")
                        .value("sam-access-token"))
                .andExpect(jsonPath("$[?(@.id==" + confirmedWithoutTicket.getId() + ")].ticketAccessToken")
                        .value(org.hamcrest.Matchers.hasItem(org.hamcrest.Matchers.nullValue())))
                .andExpect(jsonPath("$[?(@.id==" + pending.getId() + ")].ticketAccessToken")
                        .value(org.hamcrest.Matchers.hasItem(org.hamcrest.Matchers.nullValue())))
                .andExpect(jsonPath("$[?(@.id==" + cancelled.getId() + ")].ticketAccessToken")
                        .value(org.hamcrest.Matchers.hasItem(org.hamcrest.Matchers.nullValue())));
    }

    @Test
    void aParticipantWithoutRegistrationsGetsAnEmptyList() throws Exception {
        account(new Participant(), "new");
        mvc.perform(get(ME).with(as("new", "PARTICIPANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void staffAreForbiddenAndVisitorsUnauthorized() throws Exception {
        mvc.perform(get(ME).with(as("admin", "ADMIN"))).andExpect(status().isForbidden());
        mvc.perform(get(ME)).andExpect(status().isUnauthorized());
    }

    private User account(User user, String name) {
        user.setFirstName(name);
        user.setLastName(name);
        user.setEmail(name + "@example.test");
        user.setPassword("unused-test-password");
        return users.saveAndFlush(user);
    }

    private Event event(Company company, String title) {
        Event event = new Event();
        event.setCompany(company);
        event.setTitle(title);
        event.setDescription("Registrations test");
        event.setCategorie("Technology");
        event.setLocation("Tunis");
        event.setCapacity(10);
        event.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 0));
        event.setEndsAt(LocalDateTime.of(2027, 1, 15, 13, 0));
        return events.saveAndFlush(event);
    }

    private EventRegistration registration(Event event, Participant who, RegistrationStatus status) {
        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(who);
        registration.setParticipant(who);
        registration.setStatus(status);
        return registrations.saveAndFlush(registration);
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }
}
