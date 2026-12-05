package com.example.backend.dashboard;

import com.example.backend.registration.EventRegistration.RegistrationStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Everything the event dashboard displays. All times are Tunisian local time. */
public record DashboardResponse(
        Long eventId,
        Phase phase,
        LocalDateTime generatedAt,
        Kpis kpis,
        List<DayCount> registrationsByDay,
        List<ParticipantEntry> participants,
        List<SessionEntry> sessions) {

    public enum Phase {
        NOT_STARTED,
        IN_PROGRESS,
        ENDED,
        CANCELLED
    }

    public enum SessionState {
        PAST,
        CURRENT,
        UPCOMING
    }

    /** "present" counts confirmed participants who checked in; rates are whole percentages. */
    public record Kpis(
            int capacity,
            int total,
            int confirmed,
            int pending,
            int cancelled,
            int remainingSeats,
            int fillRate,
            int present,
            int absent,
            int attendanceRate) {
    }

    /** Registrations received on one day, and the running total up to that day. */
    public record DayCount(LocalDate day, int count, int total) {
    }

    public record ParticipantEntry(
            Long registrationId,
            String firstName,
            String lastName,
            String email,
            RegistrationStatus status,
            LocalDateTime registeredAt,
            LocalDateTime checkedInAt) {
    }

    public record SessionEntry(
            Long id,
            String title,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            SessionState state) {
    }
}
