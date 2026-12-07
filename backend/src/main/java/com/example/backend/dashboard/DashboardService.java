package com.example.backend.dashboard;

import com.example.backend.dashboard.DashboardResponse.Kpis;
import com.example.backend.dashboard.DashboardResponse.ParticipantEntry;
import com.example.backend.dashboard.DashboardResponse.Phase;
import com.example.backend.dashboard.DashboardResponse.SessionEntry;
import com.example.backend.dashboard.DashboardResponse.StatusBreakdown;
import com.example.backend.dashboard.DashboardResponse.StatusShare;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventStaffAccess;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.schedule.ScheduleItem;
import com.example.backend.schedule.ScheduleItemRepository;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final EventStaffAccess eventStaffAccess;
    private final RegistrationRepository registrationRepository;
    private final ScheduleItemRepository scheduleItemRepository;
    private final EventClock eventClock;

    public DashboardService(
            EventStaffAccess eventStaffAccess,
            RegistrationRepository registrationRepository,
            ScheduleItemRepository scheduleItemRepository,
            EventClock eventClock) {
        this.eventStaffAccess = eventStaffAccess;
        this.registrationRepository = registrationRepository;
        this.scheduleItemRepository = scheduleItemRepository;
        this.eventClock = eventClock;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(Long eventId) {
        Event event = eventStaffAccess.requireStaff(eventId);
        LocalDateTime now = eventClock.now();
        List<EventRegistration> registrations = registrationRepository.findByEventId(eventId);
        List<SessionEntry> sessions = sessionsOf(event);
        List<LocalDateTime> registrationTimes = registrations.stream()
                .map(EventRegistration::getRegisteredAt)
                .toList();

        return new DashboardResponse(
                eventId,
                phaseOf(event, now),
                now.truncatedTo(ChronoUnit.SECONDS),
                kpisOf(event, registrations, sessions.size()),
                dayCountOf(event),
                sessions,
                statusBreakdownOf(registrations),
                RegistrationTimeline.of(registrationTimes, now),
                participantsOf(registrations));
    }

    // A period includes its start and excludes its end.
    private Phase phaseOf(Event event, LocalDateTime now) {
        if (event.getStatus() == Event.EventStatus.CANCELLED) return Phase.CANCELLED;
        if (now.isBefore(event.getStartsAt())) return Phase.NOT_STARTED;
        if (now.isBefore(event.getEndsAt())) return Phase.IN_PROGRESS;
        return Phase.ENDED;
    }

    private Kpis kpisOf(Event event, List<EventRegistration> registrations, int sessionsCount) {
        int confirmed = countWithStatus(registrations, RegistrationStatus.CONFIRMED);
        int present = (int) registrations.stream()
                .filter(registration -> registration.getStatus() == RegistrationStatus.CONFIRMED)
                .filter(registration -> registration.getCheckedInAt() != null)
                .count();
        int capacity = event.getCapacity();

        return new Kpis(
                capacity,
                registrations.size(),
                confirmed,
                Math.max(capacity - confirmed, 0),
                percentage(confirmed, capacity),
                present,
                confirmed - present,
                percentage(present, confirmed),
                sessionsCount);
    }

    private int countWithStatus(List<EventRegistration> registrations, RegistrationStatus status) {
        return (int) registrations.stream()
                .filter(registration -> registration.getStatus() == status)
                .count();
    }

    private int percentage(int part, int whole) {
        return whole > 0 ? (int) Math.round(part * 100.0 / whole) : 0;
    }

    private StatusBreakdown statusBreakdownOf(List<EventRegistration> registrations) {
        return new StatusBreakdown(
                shareOf(registrations, RegistrationStatus.CONFIRMED),
                shareOf(registrations, RegistrationStatus.PENDING),
                shareOf(registrations, RegistrationStatus.CANCELLED));
    }

    private StatusShare shareOf(List<EventRegistration> registrations, RegistrationStatus status) {
        int count = countWithStatus(registrations, status);
        return new StatusShare(count, percentage(count, registrations.size()));
    }

    private List<ParticipantEntry> participantsOf(List<EventRegistration> registrations) {
        return registrations.stream()
                .map(registration -> new ParticipantEntry(
                        registration.getId(),
                        registration.getUser().getFirstName(),
                        registration.getUser().getLastName(),
                        registration.getUser().getEmail(),
                        registration.getStatus(),
                        registration.getRegisteredAt(),
                        registration.getCheckedInAt()))
                .sorted(Comparator
                        .comparing(ParticipantEntry::lastName, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(ParticipantEntry::firstName, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(ParticipantEntry::registrationId))
                .toList();
    }

    // Calendar days the event covers. An end at exactly midnight does not add a day.
    private int dayCountOf(Event event) {
        LocalDate firstDay = event.getStartsAt().toLocalDate();
        LocalDate lastDay = event.getEndsAt().minusNanos(1).toLocalDate();
        return (int) Math.max(ChronoUnit.DAYS.between(firstDay, lastDay) + 1, 1);
    }

    private List<SessionEntry> sessionsOf(Event event) {
        LocalDate firstDay = event.getStartsAt().toLocalDate();
        return scheduleItemRepository.findByEventIdOrderByStartsAtAsc(event.getId()).stream()
                .map(item -> sessionEntry(item, firstDay))
                .toList();
    }

    // A session that runs past midnight belongs to the day it starts.
    private SessionEntry sessionEntry(ScheduleItem item, LocalDate firstDay) {
        return new SessionEntry(
                item.getId(),
                item.getTitle(),
                (int) ChronoUnit.DAYS.between(firstDay, item.getStartsAt().toLocalDate()) + 1,
                Duration.between(item.getStartsAt(), item.getEndsAt()).toMinutes());
    }
}
