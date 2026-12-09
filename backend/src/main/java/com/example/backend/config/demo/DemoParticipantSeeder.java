package com.example.backend.config.demo;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import org.springframework.stereotype.Component;

import com.example.backend.config.demo.DemoCompanies.Person;
import com.example.backend.event.EventClock;
import com.example.backend.user.Participant;
import com.example.backend.user.UserRepository;

/** Creates the demo participant accounts. */
@Component
class DemoParticipantSeeder {

    private final UserRepository users;
    private final DemoPassword password;
    private final DemoBackdater backdater;
    private final EventClock clock;

    DemoParticipantSeeder(UserRepository users, DemoPassword password,
            DemoBackdater backdater, EventClock clock) {
        this.users = users;
        this.password = password;
        this.backdater = backdater;
        this.clock = clock;
    }

    List<Participant> seed() {
        Random random = new Random(DemoConstants.RANDOM_SEED);
        LocalDateTime now = clock.now();
        List<Participant> participants = new ArrayList<>();
        for (Person person : DemoParticipantNames.all()) {
            Participant participant = create(person);
            users.saveAndFlush(participant);
            // Accounts are a few weeks old, so they exist before their registrations.
            backdater.userCreatedAt(participant.getId(), now.minusDays(40 + random.nextInt(50)));
            participants.add(participant);
        }
        return participants;
    }

    private Participant create(Person person) {
        String email = DemoParticipantNames.emailOf(person);
        if (users.existsByEmailIgnoreCase(email)) {
            throw new IllegalStateException("Demo account e-mail already used: " + email);
        }
        Participant participant = new Participant();
        participant.setFirstName(person.firstName());
        participant.setLastName(person.lastName());
        participant.setEmail(email);
        participant.setPassword(password.hash());
        participant.setActive(true);
        participant.setEmailVerified(true);
        return participant;
    }
}
