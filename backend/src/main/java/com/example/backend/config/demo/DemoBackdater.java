package com.example.backend.config.demo;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Writes the dates that the entities fix at creation (registration date, ticket date, check-in
 * date, account creation). Those columns are not updatable through JPA, so the rows are saved
 * first and the dates are set afterwards with plain SQL. Times given here are Tunisian local time.
 */
@Component
class DemoBackdater {

    private final JdbcTemplate jdbc;

    DemoBackdater(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    void userCreatedAt(Long userId, LocalDateTime time) {
        jdbc.update("update users set created_at = ?, updated_at = ? where id = ?", time, time, userId);
    }

    void registeredAt(Long registrationId, LocalDateTime time) {
        jdbc.update("update event_registrations set registered_at = ? where id = ?", time, registrationId);
    }

    void ticketIssuedAt(Long ticketId, LocalDateTime time) {
        jdbc.update("update tickets set issued_at = ? where id = ?", utc(time), ticketId);
    }

    void checkedInAt(Long checkInId, LocalDateTime time) {
        jdbc.update("update check_ins set checked_in_at = ? where id = ?", utc(time), checkInId);
    }

    private static OffsetDateTime utc(LocalDateTime tunisianTime) {
        return tunisianTime.atZone(DemoConstants.EVENT_ZONE).toInstant().atOffset(ZoneOffset.UTC);
    }
}
