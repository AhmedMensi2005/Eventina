package com.example.backend.event;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.TimeZone;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class EventClockTests {

    // Tunisia is UTC+1 all year. The server's own zone must not matter.
    @ParameterizedTest
    @ValueSource(strings = {"UTC", "Africa/Tunis", "America/New_York", "Asia/Tokyo"})
    void nowIsTunisianTimeWhateverTheServerZone(String serverZone) {
        TimeZone original = TimeZone.getDefault();
        try {
            TimeZone.setDefault(TimeZone.getTimeZone(serverZone));

            assertThat(at("2027-01-15T08:00:00Z").now()).isEqualTo(LocalDateTime.of(2027, 1, 15, 9, 0));
            assertThat(at("2027-07-15T08:00:00Z").now()).isEqualTo(LocalDateTime.of(2027, 7, 15, 9, 0));
            assertThat(at("2027-01-15T23:30:00Z").now()).isEqualTo(LocalDateTime.of(2027, 1, 16, 0, 30));
        } finally {
            TimeZone.setDefault(original);
        }
    }

    private static EventClock at(String instant) {
        return new EventClock(Clock.fixed(Instant.parse(instant), ZoneOffset.UTC));
    }
}
