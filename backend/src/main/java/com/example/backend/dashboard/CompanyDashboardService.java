package com.example.backend.dashboard;

import com.example.backend.company.Company;
import com.example.backend.dashboard.CompanyDashboardResponse.EventEntry;
import com.example.backend.dashboard.CompanyDashboardResponse.Kpis;
import com.example.backend.dashboard.CompanyDashboardResponse.NextEvent;
import com.example.backend.dashboard.CompanyDashboardResponse.RegistrationsOverTime;
import com.example.backend.dashboard.CompanyDashboardResponse.State;
import com.example.backend.dashboard.CompanyDashboardResponse.Team;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.registration.RegistrationRepository.RegistrationFigure;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompanyDashboardService {

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final EventClock eventClock;

    public CompanyDashboardService(
            UserRepository userRepository,
            EventRepository eventRepository,
            RegistrationRepository registrationRepository,
            EventClock eventClock) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.eventClock = eventClock;
    }

    @Transactional(readOnly = true)
    public CompanyDashboardResponse getDashboard() {
        User user = signedInUser();
        Company company = companyOf(user);
        LocalDateTime now = eventClock.now();

        // Each role only sees the events in its own scope: the whole company
        // for admins, managed events for managers, assigned events for
        // organizers.
        List<Event> events;
        if (user instanceof Admin) {
            events = eventRepository.findByCompanyId(company.getId());
        } else if (user instanceof Manager manager) {
            events = eventRepository.findByCompanyIdAndManagerId(company.getId(), manager.getId());
        } else if (user instanceof Organizer organizer) {
            events = eventRepository.findByCompanyIdAndOrganizersId(company.getId(), organizer.getId());
        } else {
            throw new AccessDeniedException("Only company staff can see this dashboard");
        }

        Set<Long> visibleEventIds = new HashSet<>();
        events.forEach(event -> visibleEventIds.add(event.getId()));

        List<RegistrationFigure> registrations =
                registrationRepository.findFiguresByCompanyId(company.getId()).stream()
                        .filter(figure -> visibleEventIds.contains(figure.getEventId()))
                        .toList();
        Map<Long, List<RegistrationFigure>> byEvent = registrations.stream()
                .collect(Collectors.groupingBy(RegistrationFigure::getEventId));

        // Newest event first.
        List<EventEntry> entries = events.stream()
                .map(event -> entryOf(event, byEvent.getOrDefault(event.getId(), List.of()), now))
                .sorted(Comparator.comparing(EventEntry::startsAt).reversed()
                        .thenComparing(EventEntry::id))
                .toList();

        List<User> members = activeMembersOf(company);
        List<LocalDateTime> times = registrations.stream()
                .map(RegistrationFigure::getRegisteredAt)
                .toList();

        return new CompanyDashboardResponse(
                company.getName(),
                now.truncatedTo(ChronoUnit.SECONDS),
                nextEventOf(entries),
                kpisOf(entries, registrations.size(), members, now),
                overTime(times, now),
                byWeekday(times),
                CategoryRanking.of(events.stream().map(Event::getCategorie).toList()),
                teamOf(members),
                entries);
    }

    // The company comes from the database record of the token's owner, never from the request.
    public Company signedInCompany() {
        return companyOf(signedInUser());
    }

    private User signedInUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = authentication == null ? null
                : userRepository.findByEmailIgnoreCase(authentication.getName()).orElse(null);

        if (!(user instanceof Admin) && !(user instanceof Manager) && !(user instanceof Organizer)) {
            throw new AccessDeniedException("Only company staff can see this dashboard");
        }
        return user;
    }

    private Company companyOf(User user) {
        Company company = null;
        if (user instanceof Admin admin) company = admin.getCompany();
        else if (user instanceof Manager manager) company = manager.getCompany();
        else if (user instanceof Organizer organizer) company = organizer.getCompany();

        if (company == null) {
            throw new AccessDeniedException("Only company staff can see this dashboard");
        }
        return company;
    }

    private EventEntry entryOf(Event event, List<RegistrationFigure> registrations, LocalDateTime now) {
        State state = stateOf(event, now);
        List<RegistrationFigure> accepted = registrations.stream()
                .filter(registration -> registration.getStatus() == RegistrationStatus.CONFIRMED)
                .toList();
        int present = (int) accepted.stream()
                .filter(registration -> registration.getCheckedInAt() != null)
                .count();
        // The one attendance rule of the page: live or finished, with at least one check-in.
        boolean hasAttendance = (state == State.LIVE || state == State.FINISHED) && present > 0;

        return new EventEntry(
                event.getId(),
                event.getTitle(),
                event.getStartsAt(),
                state,
                registrations.size(),
                accepted.size(),
                event.getCapacity(),
                hasAttendance ? present : 0,
                hasAttendance ? DashboardService.percentage(present, accepted.size()) : null);
    }

    // A period includes its start and excludes its end.
    private State stateOf(Event event, LocalDateTime now) {
        if (event.getStatus() == Event.EventStatus.CANCELLED) return State.CANCELLED;
        if (event.getStatus() == Event.EventStatus.DRAFT) return State.DRAFT;
        if (now.isBefore(event.getStartsAt())) return State.UPCOMING;
        if (now.isBefore(event.getEndsAt())) return State.LIVE;
        return State.FINISHED;
    }

    private NextEvent nextEventOf(List<EventEntry> entries) {
        return entries.stream()
                .filter(entry -> entry.state() == State.UPCOMING)
                .min(Comparator.comparing(EventEntry::startsAt).thenComparing(EventEntry::id))
                .map(entry -> new NextEvent(
                        entry.title(), entry.startsAt(), entry.accepted(), entry.capacity()))
                .orElse(null);
    }

    private Kpis kpisOf(List<EventEntry> entries, int registrations, List<User> members, LocalDateTime now) {
        // Attendance totals are pooled: all present people over all accepted people.
        List<EventEntry> attended = entries.stream()
                .filter(entry -> entry.attendanceRate() != null)
                .toList();
        Integer attendanceRate = attended.isEmpty() ? null : DashboardService.percentage(
                attended.stream().mapToInt(EventEntry::present).sum(),
                attended.stream().mapToInt(EventEntry::accepted).sum());

        // Fill rate covers published events that have not ended.
        List<EventEntry> open = entries.stream()
                .filter(entry -> entry.state() == State.UPCOMING || entry.state() == State.LIVE)
                .toList();
        int fillRate = DashboardService.percentage(
                open.stream().mapToInt(EventEntry::accepted).sum(),
                open.stream().mapToInt(EventEntry::capacity).sum());

        YearMonth month = YearMonth.from(now);
        int addedThisMonth = (int) members.stream()
                .filter(member -> YearMonth.from(member.getCreatedAt()).equals(month))
                .count();

        return new Kpis(
                entries.size(),
                countWithState(entries, State.LIVE),
                countWithState(entries, State.UPCOMING),
                registrations,
                attendanceRate,
                fillRate,
                members.size(),
                addedThisMonth);
    }

    private int countWithState(List<EventEntry> entries, State state) {
        return (int) entries.stream().filter(entry -> entry.state() == state).count();
    }

    private RegistrationsOverTime overTime(List<LocalDateTime> times, LocalDateTime now) {
        var daily = RegistrationTimeline.of(times, now);
        return new RegistrationsOverTime(
                daily.last7Days(),
                daily.lastMonth(),
                RegistrationTimeline.lastMonths(times, now, 12));
    }

    // Seven counts, Monday first.
    private List<Integer> byWeekday(List<LocalDateTime> times) {
        Integer[] counts = new Integer[DayOfWeek.values().length];
        Arrays.fill(counts, 0);
        times.forEach(time -> counts[time.getDayOfWeek().getValue() - 1]++);
        return List.of(counts);
    }

    private List<User> activeMembersOf(Company company) {
        return Stream.<User>concat(
                        Stream.concat(company.getAdmins().stream(), company.getManagers().stream()),
                        company.getOrganizers().stream())
                .filter(User::isActive)
                .toList();
    }

    private Team teamOf(List<User> members) {
        return new Team(
                (int) members.stream().filter(Admin.class::isInstance).count(),
                (int) members.stream().filter(Manager.class::isInstance).count(),
                (int) members.stream().filter(Organizer.class::isInstance).count());
    }
}
