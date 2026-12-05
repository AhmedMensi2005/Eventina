package com.example.backend.checkin;

import static org.assertj.core.api.Assertions.*;

import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.BackendApplication;
import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.ticket.Ticket;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.ticket.TicketTokenGenerator;
import com.example.backend.user.Organizer;
import com.example.backend.user.Participant;
import com.example.backend.user.UserRepository;

/** Two independent application lifecycles, not merely a JPA first-level cache reload. */
class CheckInRestartTests {
    @TempDir Path temporaryDirectory;

    @Test
    void attendanceAndConsumptionSurviveApplicationRestart() {
        String url = System.getProperty("eventina.checkin.restart-url", "jdbc:h2:file:"
            + temporaryDirectory.resolve("attendance").toString().replace('\\', '/') + ";MODE=PostgreSQL");
        CheckInResponse original;
        String code;
        var security = SecurityContextHolder.createEmptyContext();
        security.setAuthentication(new UsernamePasswordAuthenticationToken("restart@eventina.test", "unused",
            List.of(new SimpleGrantedAuthority("ROLE_ORGANIZER"))));
        SecurityContextHolder.setContext(security);
        try {
            try (var context = start(url, "update")) {
                var fixture = new TransactionTemplate(context.getBean(PlatformTransactionManager.class))
                    .execute(state -> seed(context));
                code = fixture.getQrToken();
                original = context.getBean(CheckInService.class).confirm(fixture.getRegistration().getEvent().getId(),
                    new CheckInRequest(code, CheckInMethod.QR_SCAN));
            }
            try (var context = start(url, "validate")) {
                var service = context.getBean(CheckInService.class);
                var request = new CheckInRequest(code, CheckInMethod.MANUAL_CODE);
                assertThat(service.verify(original.eventId(), request)).isEqualTo(original);
                assertThat(service.stats(original.eventId()).totalCheckedInParticipants()).isEqualTo(1);
                assertThatThrownBy(() -> service.confirm(original.eventId(), request))
                    .isInstanceOfSatisfying(CheckInException.class, e -> assertThat(e.getCode()).isEqualTo("ALREADY_CHECKED_IN"));
            }
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private ConfigurableApplicationContext start(String url, String ddl) {
        boolean postgres = url.startsWith("jdbc:postgresql:");
        return new SpringApplicationBuilder(BackendApplication.class).run(
            "--spring.profiles.active=test", "--server.port=0", "--spring.config.import=",
            "--spring.datasource.url=" + url,
            "--spring.datasource.driver-class-name=" + (postgres ? "org.postgresql.Driver" : "org.h2.Driver"),
            "--spring.datasource.username=" + (postgres ? "postgres" : "sa"), "--spring.datasource.password=",
            "--spring.jpa.hibernate.ddl-auto=" + ddl, "--spring.jpa.open-in-view=false",
            "--eventina.email.enabled=false");
    }

    private Ticket seed(ConfigurableApplicationContext context) {
        Company company = new Company();
        company.setName("Restart isolated fixture");
        context.getBean(CompanyRepository.class).saveAndFlush(company);
        Organizer operator = new Organizer();
        operator.setFirstName("Restart");
        operator.setLastName("Operator");
        operator.setEmail("restart@eventina.test");
        operator.setPassword("unused-test-password");
        operator.setCompany(company);
        var users = context.getBean(UserRepository.class);
        users.saveAndFlush(operator);
        Participant participant = new Participant();
        participant.setFirstName("Restart");
        participant.setLastName("Participant");
        participant.setEmail("participant@eventina.test");
        participant.setPassword("unused-test-password");
        users.saveAndFlush(participant);
        Event event = new Event();
        event.setCompany(company);
        event.setTitle("Restart test");
        event.setDescription("Restart fixture");
        event.setCategorie("Technology");
        event.setLocation("Tunis");
        event.setCapacity(10);
        event.setStartsAt(LocalDateTime.of(2026, 12, 5, 10, 0));
        event.setEndsAt(event.getStartsAt().plusHours(2));
        event.setOrganizers(new ArrayList<>(List.of(operator)));
        context.getBean(EventRepository.class).saveAndFlush(event);
        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registration.setStatus(EventRegistration.RegistrationStatus.CONFIRMED);
        context.getBean(RegistrationRepository.class).saveAndFlush(registration);
        var generator = context.getBean(TicketTokenGenerator.class);
        return context.getBean(TicketRepository.class).saveAndFlush(
            new Ticket(registration, generator.generate(), generator.generate()));
    }
}
