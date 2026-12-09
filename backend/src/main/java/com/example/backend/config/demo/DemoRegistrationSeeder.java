package com.example.backend.config.demo;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;

import org.springframework.stereotype.Component;

import com.example.backend.answer.Answer;
import com.example.backend.answer.AnswerRepository;
import com.example.backend.config.demo.DemoEventSeeder.SeededEvent;
import com.example.backend.config.demo.DemoEvents.Crowd;
import com.example.backend.config.demo.DemoEvents.TimeState;
import com.example.backend.config.demo.DemoJoinFormSeeder.SeededQuestion;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.ticket.Ticket;
import com.example.backend.ticket.TicketRepository;
import com.example.backend.ticket.TicketTokenGenerator;
import com.example.backend.user.Participant;

/**
 * Creates registrations with their answers, tickets and check-ins.
 *
 * <p>Everything is saved through repositories. The approval service is never called, so no
 * ticket event is published and no e-mail is sent.</p>
 */
@Component
class DemoRegistrationSeeder {

    /** Registrations of an event are spread over this many days before it (or before now). */
    private static final int SPREAD_DAYS = 21;

    private final RegistrationRepository registrations;
    private final AnswerRepository answers;
    private final TicketRepository tickets;
    private final TicketTokenGenerator tokens;
    private final DemoCheckInSeeder checkInSeeder;
    private final DemoBackdater backdater;
    private final EventClock clock;

    DemoRegistrationSeeder(RegistrationRepository registrations, AnswerRepository answers,
            TicketRepository tickets, TicketTokenGenerator tokens, DemoCheckInSeeder checkInSeeder,
            DemoBackdater backdater, EventClock clock) {
        this.registrations = registrations;
        this.answers = answers;
        this.tickets = tickets;
        this.tokens = tokens;
        this.checkInSeeder = checkInSeeder;
        this.backdater = backdater;
        this.clock = clock;
    }

    void seed(List<SeededEvent> events, Map<Long, List<SeededQuestion>> forms, List<Participant> participants) {
        LocalDateTime now = clock.now();
        for (int i = 0; i < events.size(); i++) {
            SeededEvent seeded = events.get(i);
            seedEvent(seeded, forms.get(seeded.event().getId()), participants,
                    new Random(DemoConstants.RANDOM_SEED + i), now);
        }
    }

    private void seedEvent(SeededEvent seeded, List<SeededQuestion> questions,
            List<Participant> participants, Random random, LocalDateTime now) {
        Crowd crowd = seeded.spec().crowd();
        List<Participant> pool = new ArrayList<>(participants);
        Collections.shuffle(pool, random);

        int total = crowd.confirmed() + crowd.rejected() + crowd.pending();
        int checkedInCount = seeded.spec().timing().state() == TimeState.UPCOMING
                ? 0
                : (int) Math.round(crowd.confirmed() * crowd.checkInPercent() / 100.0);

        for (int n = 0; n < total; n++) {
            RegistrationStatus status = statusAt(n, crowd);
            LocalDateTime registeredAt = registeredAt(seeded.event(), random, now);
            EventRegistration registration = register(seeded.event(), pool.get(n), status, registeredAt);
            answer(registration, questions, random);
            if (status == RegistrationStatus.CONFIRMED) {
                Ticket ticket = issueTicket(registration, registeredAt, random, now);
                if (n < checkedInCount) {
                    checkInSeeder.checkIn(registration, ticket, now, random);
                }
            }
        }
    }

    // Confirmed first, then rejected, then pending; the participants are already shuffled.
    private static RegistrationStatus statusAt(int position, Crowd crowd) {
        if (position < crowd.confirmed()) {
            return RegistrationStatus.CONFIRMED;
        }
        return position < crowd.confirmed() + crowd.rejected()
                ? RegistrationStatus.CANCELLED
                : RegistrationStatus.PENDING;
    }

    private EventRegistration register(Event event, Participant participant, RegistrationStatus status,
            LocalDateTime registeredAt) {
        EventRegistration registration = new EventRegistration();
        registration.setEvent(event);
        registration.setUser(participant);
        registration.setParticipant(participant);
        registration.setStatus(status);
        registrations.saveAndFlush(registration);
        backdater.registeredAt(registration.getId(), registeredAt);
        return registration;
    }

    // Most registrations arrive close to the event: the random value is squared to cluster them.
    private static LocalDateTime registeredAt(Event event, Random random, LocalDateTime now) {
        LocalDateTime latest = (event.getStartsAt().isBefore(now) ? event.getStartsAt() : now).minusHours(1);
        double u = random.nextDouble();
        return latest.minusMinutes((long) (SPREAD_DAYS * 24 * 60 * u * u));
    }

    private void answer(EventRegistration registration, List<SeededQuestion> questions, Random random) {
        for (SeededQuestion seeded : questions) {
            Answer answer = new Answer();
            answer.setRegistration(registration);
            answer.setQuestion(seeded.question());
            answer.setContent(seeded.answers().get(random.nextInt(seeded.answers().size())));
            answers.save(answer);
        }
    }

    private Ticket issueTicket(EventRegistration registration, LocalDateTime registeredAt,
            Random random, LocalDateTime now) {
        String accessToken = tokens.generate();
        String qrToken;
        do {
            qrToken = tokens.generate();
        } while (accessToken.equals(qrToken));

        Ticket ticket = tickets.saveAndFlush(new Ticket(registration, accessToken, qrToken));
        LocalDateTime issued = registeredAt.plusHours(1 + random.nextInt(48));
        backdater.ticketIssuedAt(ticket.getId(), issued.isAfter(now) ? now : issued);
        return ticket;
    }
}
