package com.example.backend.dashboard;

import com.example.backend.dashboard.DashboardResponse.DayCount;
import com.example.backend.dashboard.DashboardResponse.Kpis;
import com.example.backend.dashboard.DashboardResponse.ParticipantEntry;
import com.example.backend.dashboard.DashboardResponse.Phase;
import com.example.backend.dashboard.DashboardResponse.SessionEntry;
import com.example.backend.dashboard.DashboardResponse.SessionState;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventStaffAccess;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.schedule.ScheduleItemRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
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

        return new DashboardResponse(
                eventId,
                phaseOf(event, now),
                now.truncatedTo(ChronoUnit.SECONDS),
                kpisOf(event, registrations),
                countByDay(registrations),
                participantsOf(registrations),
                sessionsOf(eventId, now));
    }

    // A period includes its start and excludes its end.
    private Phase phaseOf(Event event, LocalDateTime now) {
        if (event.getStatus() == Event.EventStatus.CANCELLED) return Phase.CANCELLED;
        if (now.isBefore(event.getStartsAt())) return Phase.NOT_STARTED;
        if (now.isBefore(event.getEndsAt())) return Phase.IN_PROGRESS;
        return Phase.ENDED;
    }

    private Kpis kpisOf(Event event, List<EventRegistration> registrations) {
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
                countWithStatus(registrations, RegistrationStatus.PENDING),
                countWithStatus(registrations, RegistrationStatus.CANCELLED),
                Math.max(capacity - confirmed, 0),
                percentage(confirmed, capacity),
                present,
                confirmed - present,
                percentage(present, confirmed));
    }

    private int countWithStatus(List<EventRegistration> registrations, RegistrationStatus status) {
        return (int) registrations.stream()
                .filter(registration -> registration.getStatus() == status)
                .count();
    }

    private int percentage(int part, int whole) {
        return whole > 0 ? (int) Math.round(part * 100.0 / whole) : 0;
    }

    private List<DayCount> countByDay(List<EventRegistration> registrations) {
        // A TreeMap keeps the days in chronological order.
        Map<LocalDate, Integer> counts = new TreeMap<>();
        for (EventRegistration registration : registrations) {
            counts.merge(registration.getRegisteredAt().toLocalDate(), 1, Integer::sum);
        }

        List<DayCount> days = new ArrayList<>();
        int total = 0;
        for (Map.Entry<LocalDate, Integer> entry : counts.entrySet()) {
            total += entry.getValue();
            days.add(new DayCount(entry.getKey(), entry.getValue(), total));
        }
        return days;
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

    private List<SessionEntry> sessionsOf(Long eventId, LocalDateTime now) {
        return scheduleItemRepository.findByEventIdOrderByStartsAtAsc(eventId).stream()
                .map(item -> new SessionEntry(
                        item.getId(),
                        item.getTitle(),
                        item.getStartsAt(),
                        item.getEndsAt(),
                        stateOf(item.getStartsAt(), item.getEndsAt(), now)))
                .toList();
    }

    private SessionState stateOf(LocalDateTime startsAt, LocalDateTime endsAt, LocalDateTime now) {
        if (now.isBefore(startsAt)) return SessionState.UPCOMING;
        if (now.isBefore(endsAt)) return SessionState.CURRENT;
        return SessionState.PAST;
    }
}
