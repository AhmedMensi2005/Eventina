package com.example.backend.event;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.springframework.stereotype.Component;

/**
 * The current time in Tunisia. Event and session times are stored as Tunisian local time,
 * so "now" must use the same zone, whatever the server's own time zone is.
 */
@Component
public class EventClock {

    private static final ZoneId EVENT_ZONE = ZoneId.of("Africa/Tunis");

    private final Clock clock;

    public EventClock() {
        this(Clock.systemUTC());
    }

    // Lets tests choose the instant.
    EventClock(Clock clock) {
        this.clock = clock;
    }

    public LocalDateTime now() {
        return LocalDateTime.ofInstant(clock.instant(), EVENT_ZONE);
    }
}
