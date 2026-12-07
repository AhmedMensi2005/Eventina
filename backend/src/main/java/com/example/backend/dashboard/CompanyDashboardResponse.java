package com.example.backend.dashboard;

import com.example.backend.dashboard.DashboardResponse.TimeBucket;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Everything the company dashboard displays. All times are Tunisian local time.
 * It holds figures and event titles only: no participant personal data.
 */
public record CompanyDashboardResponse(
        String companyName,
        LocalDateTime generatedAt,
        NextEvent nextEvent,
        Kpis kpis,
        RegistrationsOverTime registrationsOverTime,
        List<Integer> registrationsByWeekday,
        List<CategoryCount> categories,
        Team team,
        List<EventEntry> events) {

    /** A published event is upcoming, live or finished depending on the current time. */
    public enum State {
        LIVE,
        UPCOMING,
        FINISHED,
        DRAFT,
        CANCELLED
    }

    /** The published event that starts soonest; null when there is none. */
    public record NextEvent(String title, LocalDateTime startsAt, int accepted, int capacity) {
    }

    /** "attendanceRate" is null while no check-in exists. */
    public record Kpis(
            int events,
            int liveEvents,
            int upcomingEvents,
            int registrations,
            Integer attendanceRate,
            int fillRate,
            int teamMembers,
            int membersAddedThisMonth) {
    }

    /** Oldest bucket first. Buckets without registrations are included with a count of 0. */
    public record RegistrationsOverTime(
            List<TimeBucket> last7Days,
            List<TimeBucket> last30Days,
            List<TimeBucket> last12Months) {
    }

    public record CategoryCount(String name, int count) {
    }

    /** Active accounts only. */
    public record Team(int admins, int managers, int organizers) {
    }

    /**
     * "registrations" counts every request, "accepted" the confirmed ones.
     * "attendanceRate" is null unless the event is live or finished and has a check-in.
     */
    public record EventEntry(
            Long id,
            String title,
            LocalDateTime startsAt,
            State state,
            int registrations,
            int accepted,
            int capacity,
            int present,
            Integer attendanceRate) {
    }
}
