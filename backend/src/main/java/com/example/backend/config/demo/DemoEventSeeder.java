package com.example.backend.config.demo;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.example.backend.config.demo.DemoCompanySeeder.SeededCompany;
import com.example.backend.config.demo.DemoEvents.Content;
import com.example.backend.config.demo.DemoEvents.EventSpec;
import com.example.backend.config.demo.DemoEvents.Timing;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventObjective;
import com.example.backend.event.EventRepository;

/** Creates the demo events, with times computed from the current Tunisian time. */
@Component
class DemoEventSeeder {

    record SeededEvent(EventSpec spec, Event event) {
    }

    private final EventRepository events;
    private final EventClock clock;

    DemoEventSeeder(EventRepository events, EventClock clock) {
        this.events = events;
        this.clock = clock;
    }

    List<SeededEvent> seed(List<SeededCompany> companies) {
        LocalDateTime now = clock.now();
        List<SeededEvent> seeded = new ArrayList<>();
        for (EventSpec spec : DemoEvents.all()) {
            seeded.add(new SeededEvent(spec, events.save(build(spec, companies.get(spec.staff().company()), now))));
        }
        return seeded;
    }

    private Event build(EventSpec spec, SeededCompany company, LocalDateTime now) {
        Content content = spec.content();
        LocalDateTime start = startOf(spec.timing(), now);

        Event event = new Event();
        event.setTitle(content.title());
        event.setDescription(content.description());
        event.setCategorie(content.category());
        event.setLocation(content.location());
        // No image: the app shows its default banner.
        event.setImageUrl(null);
        event.setStartsAt(start);
        event.setEndsAt(start.plusMinutes(spec.timing().durationMinutes()));
        event.setCapacity(spec.crowd().capacity());
        event.setStatus(Event.EventStatus.PUBLISHED);
        event.setPrivacy(Event.Privacy.PUBLIC);
        event.setObjectives(objectivesOf(content.objectives()));
        event.setCompany(company.company());
        event.setManager(company.managers().get(spec.staff().manager()));
        spec.staff().organizers().forEach(index -> event.addOrganizer(company.organizers().get(index)));
        return event;
    }

    /** A live event started {@code anchorMinutes} ago (to the 5 minutes); others use a fixed day and hour. */
    static LocalDateTime startOf(Timing timing, LocalDateTime now) {
        if (timing.state() == DemoEvents.TimeState.LIVE) {
            LocalDateTime rounded = now.truncatedTo(ChronoUnit.MINUTES).minusMinutes(now.getMinute() % 5);
            return rounded.minusMinutes(timing.anchorMinutes());
        }
        return now.toLocalDate().plusDays(timing.dayOffset()).atTime(timing.startHour(), 0);
    }

    private List<EventObjective> objectivesOf(List<String> lines) {
        List<EventObjective> objectives = new ArrayList<>();
        for (int i = 0; i < lines.size(); i++) {
            String[] parts = lines.get(i).split("\\|", 2);
            objectives.add(new EventObjective(parts[0], parts[1], i));
        }
        return objectives;
    }
}
