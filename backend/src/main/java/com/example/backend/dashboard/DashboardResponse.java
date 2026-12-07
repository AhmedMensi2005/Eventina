package com.example.backend.dashboard;

import com.example.backend.registration.EventRegistration.RegistrationStatus;
import java.time.LocalDateTime;
import java.util.List;

/** Everything the event dashboard displays. All times are Tunisian local time. */
public record DashboardResponse(
        Long eventId,
        Phase phase,
        LocalDateTime generatedAt,
        Kpis kpis,
        int eventDayCount,
        List<SessionEntry> sessions,
        StatusBreakdown registrationsByStatus,
        RegistrationsOverTime registrationsOverTime,
        List<ParticipantEntry> participants) {

    public enum Phase {
        NOT_STARTED,
        IN_PROGRESS,
        ENDED,
        CANCELLED
    }

    /** "present" counts confirmed participants who checked in; rates are whole percentages. */
    public record Kpis(
            int capacity,
            int total,
            int confirmed,
            int remainingSeats,
            int fillRate,
            int present,
            int absent,
            int attendanceRate,
            int sessionsCount) {
    }

    /** "day" is 1 for the first day of the event. */
    public record SessionEntry(Long id, String title, int day, long durationMinutes) {
    }

    /** Number of registrations with one status, and its whole percentage of all of them. */
    public record StatusShare(int count, int percentage) {
    }

    /** "accepted" are the confirmed registrations, "refused" the cancelled ones. */
    public record StatusBreakdown(StatusShare accepted, StatusShare pending, StatusShare refused) {
    }

    /** Registrations received during one hour or one day, starting at "start". */
    public record TimeBucket(LocalDateTime start, int count) {
    }

    /** Oldest bucket first. Buckets without registrations are included with a count of 0. */
    public record RegistrationsOverTime(
            List<TimeBucket> lastDay,
            List<TimeBucket> last7Days,
            List<TimeBucket> lastMonth) {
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
}
