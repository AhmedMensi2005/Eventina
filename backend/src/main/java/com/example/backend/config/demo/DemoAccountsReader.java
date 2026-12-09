package com.example.backend.config.demo;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.config.demo.DemoCompanies.CompanySpec;
import com.example.backend.event.Event;
import com.example.backend.event.EventClock;
import com.example.backend.event.EventRepository;
import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.RegistrationRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.Participant;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/** Builds the list of demo accounts, with what each one is good for, from the database. */
@Component
public class DemoAccountsReader {

    private final CompanyRepository companies;
    private final EventRepository events;
    private final UserRepository users;
    private final RegistrationRepository registrations;
    private final EventClock clock;

    DemoAccountsReader(CompanyRepository companies, EventRepository events, UserRepository users,
            RegistrationRepository registrations, EventClock clock) {
        this.companies = companies;
        this.events = events;
        this.users = users;
        this.registrations = registrations;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<DemoAccount> read() {
        LocalDateTime now = clock.now();
        List<DemoAccount> rows = new ArrayList<>();
        users.findByEmailIgnoreCase(DemoConstants.LEGACY_ADMIN_EMAIL)
                .ifPresent(user -> addLegacyAdmin(rows, user));
        for (CompanySpec spec : DemoCompanies.all()) {
            companies.findByEmail(spec.companyEmail())
                    .ifPresent(company -> addStaff(rows, company, now));
        }
        addParticipants(rows, now);
        return rows;
    }

    private void addLegacyAdmin(List<DemoAccount> rows, User user) {
        if (user instanceof Admin admin && admin.getCompany() != null) {
            Company company = admin.getCompany();
            rows.add(row(company, "ADMIN", admin,
                    "Original dev admin, company dashboard with " + events.findByCompanyId(company.getId()).size()
                            + " dev events that have no demo registrations"));
        }
    }

    private void addStaff(List<DemoAccount> rows, Company company, LocalDateTime now) {
        List<Event> companyEvents = events.findByCompanyId(company.getId());
        long live = countIn(companyEvents, "LIVE", now);
        long upcoming = countIn(companyEvents, "UPCOMING", now);
        long past = countIn(companyEvents, "PAST", now);

        for (Admin admin : company.getAdmins()) {
            rows.add(row(company, "ADMIN", admin, "Admin of the company: company dashboard over "
                    + companyEvents.size() + " events (" + live + " live, " + upcoming + " upcoming, " + past
                    + " past); accepts or rejects requests on every event"));
        }
        for (Manager manager : company.getManagers()) {
            rows.add(row(company, "MANAGER", manager, "Manager of "
                    + labels(companyEvents, now, event -> event.getManager() != null
                            && event.getManager().getId().equals(manager.getId()))));
        }
        for (Organizer organizer : company.getOrganizers()) {
            rows.add(row(company, "ORGANIZER", organizer, "Organizer (check-in and requests) on "
                    + labels(companyEvents, now, event -> event.getOrganizers().stream()
                            .anyMatch(o -> o.getId().equals(organizer.getId())))));
        }
    }

    private void addParticipants(List<DemoAccount> rows, LocalDateTime now) {
        Map<Long, List<EventRegistration>> byUser = registrations.findAll().stream()
                .collect(Collectors.groupingBy(registration -> registration.getUser().getId()));
        users.findAll().stream()
                .filter(user -> user instanceof Participant
                        && user.getEmail().endsWith("@" + DemoConstants.PARTICIPANT_DOMAIN))
                .sorted(Comparator.comparing(User::getId))
                .forEach(user -> rows.add(new DemoAccount("", "", "PARTICIPANT", fullName(user), user.getEmail(),
                        DemoConstants.PASSWORD, participantNotes(byUser.get(user.getId()), now))));
    }

    private String participantNotes(List<EventRegistration> userRegistrations, LocalDateTime now) {
        if (userRegistrations == null || userRegistrations.isEmpty()) {
            return "No registration yet: register to an upcoming event";
        }
        return userRegistrations.stream()
                .sorted(Comparator.comparing(registration -> registration.getEvent().getId()))
                .map(registration -> describe(registration, now))
                .collect(Collectors.joining("; "));
    }

    // CANCELLED registrations are shown to the participant as "Rejected".
    private static String describe(EventRegistration registration, LocalDateTime now) {
        String event = label(registration.getEvent(), now);
        return switch (registration.getStatus()) {
            case PENDING -> "PENDING request on " + event;
            case CONFIRMED -> "CONFIRMED with a ticket on " + event
                    + (registration.getCheckedInAt() != null ? ", checked in" : ", not checked in");
            case CANCELLED -> "REJECTED on " + event;
        };
    }

    private static String labels(List<Event> events, LocalDateTime now,
            java.util.function.Predicate<Event> filter) {
        List<String> labels = events.stream().filter(filter).map(event -> label(event, now)).toList();
        return labels.isEmpty() ? "no event" : String.join(", ", labels);
    }

    private static long countIn(List<Event> events, String state, LocalDateTime now) {
        return events.stream().filter(event -> stateOf(event, now).equals(state)).count();
    }

    private static String label(Event event, LocalDateTime now) {
        return stateOf(event, now) + " event \"" + event.getTitle() + "\"";
    }

    static String stateOf(Event event, LocalDateTime now) {
        if (now.isBefore(event.getStartsAt())) {
            return "UPCOMING";
        }
        return now.isAfter(event.getEndsAt()) ? "PAST" : "LIVE";
    }

    private static DemoAccount row(Company company, String role, User user, String notes) {
        return new DemoAccount(company.getName(), String.valueOf(company.getCategory()), role,
                fullName(user), user.getEmail(), DemoConstants.PASSWORD, notes);
    }

    private static String fullName(User user) {
        return user.getFirstName() + " " + user.getLastName();
    }
}
