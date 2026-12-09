
package com.example.backend.config;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyCategory;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventObjective;
import com.example.backend.event.EventRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

@Component
@Profile("dev")
public class DataInitializer implements CommandLineRunner {

    private static final String DEFAULT_EVENT_IMAGE = "/images/eventina-logo.svg";

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            CompanyRepository companyRepository,
            UserRepository userRepository,
            EventRepository eventRepository,
            PasswordEncoder passwordEncoder) {

        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {

        System.out.println("Initializing Eventina development data...");

        // 1. COMPANY
        // The seeded admin's company comes first: its email can be edited on the company page.
        Company company = userRepository
                .findByEmailIgnoreCase("admin@test.com")
                .map(user -> user instanceof Admin seeded ? seeded.getCompany() : null)
                .or(() -> companyRepository.findByEmail("dev@eventina.test"))
                .orElseGet(() -> {
                    Company newCompany = new Company();
                    newCompany.setName("Eventina Test Company");
                    newCompany.setEmail("dev@eventina.test");
                    newCompany.setCategory(CompanyCategory.ENTREPRISE);
                    return companyRepository.save(newCompany);
                });
        if (company.getCategory() == null) {
            company.setCategory(CompanyCategory.ENTREPRISE);
        }

        // 2. ADMIN
        Admin admin = getOrCreateAdmin(
                "admin@test.com",
                "Admin",
                "Eventina",
                company
        );

        // 3. MANAGERS
        Manager camille = getOrCreateManager(
                "camille@test.com",
                "Camille",
                "Martin",
                company
        );

        Manager thomas = getOrCreateManager(
                "thomas@test.com",
                "Thomas",
                "Leroy",
                company
        );

        // 4. ORGANIZERS
        Organizer yassine = getOrCreateOrganizer(
                "yassine@test.com",
                "Yassine",
                "Benali",
                company
        );

        Organizer lea = getOrCreateOrganizer(
                "lea@test.com",
                "Léa",
                "Dubois",
                company
        );

        Organizer ines = getOrCreateOrganizer(
                "ines@test.com",
                "Inès",
                "Moreau",
                company
        );

        // 5. EVENTS

        // Event 1:
        // Company: Eventina Test Company
        // Manager: Camille
        // Organizers: Yassine, Léa, Inès

        createEventIfMissing(
                "Tech Innovation Summit",
                "A technology and innovation summit.",
                "Technology",
                "Paris",
                company,
                camille,
                100,
                10,
                yassine,
                lea,
                ines
        );

        // Event 2:
        // Company: Eventina Test Company
        // Manager: Thomas
        // Organizers: Léa, Inès

        createEventIfMissing(
                "Digital Business Conference",
                "A conference about digital business.",
                "Business",
                "Lyon",
                company,
                thomas,
                200,
                20,
                lea,
                ines
        );

        System.out.println("--------------------------------");
        System.out.println("Eventina test data initialized.");
        System.out.println("Company ID: " + company.getId());
        System.out.println("Admin: " + admin.getEmail());
        System.out.println("Managers: 2");
        System.out.println("Organizers: 3");
        System.out.println("Events: 2");
        System.out.println("--------------------------------");
    }

    // ADMIN
    private Admin getOrCreateAdmin(
            String email,
            String firstName,
            String lastName,
            Company company) {

        User existing = userRepository
                .findByEmailIgnoreCase(email)
                .orElse(null);

        Admin admin;

        if (existing == null) {
            admin = new Admin();
            admin.setPassword(passwordEncoder.encode("Password123!"));
        } else if (existing instanceof Admin existingAdmin) {
            admin = existingAdmin;
        } else {
            throw new IllegalStateException(
                    email + " already exists with another user role."
            );
        }

        admin.setFirstName(firstName);
        admin.setLastName(lastName);
        admin.setEmail(email);
        admin.setCompany(company);
        admin.setActive(true);
        admin.setEmailVerified(true);

        return userRepository.save(admin);
    }

    // MANAGER
    private Manager getOrCreateManager(
            String email,
            String firstName,
            String lastName,
            Company company) {

        User existing = userRepository
                .findByEmailIgnoreCase(email)
                .orElse(null);

        Manager manager;

        if (existing == null) {
            manager = new Manager();
            manager.setPassword(passwordEncoder.encode("Password123!"));
        } else if (existing instanceof Manager existingManager) {
            manager = existingManager;
        } else {
            throw new IllegalStateException(
                    email + " already exists with another user role."
            );
        }

        manager.setFirstName(firstName);
        manager.setLastName(lastName);
        manager.setEmail(email);
        manager.setCompany(company);
        manager.setActive(true);
        manager.setEmailVerified(true);

        return userRepository.save(manager);
    }

    // ORGANIZER
    private Organizer getOrCreateOrganizer(
            String email,
            String firstName,
            String lastName,
            Company company) {

        User existing = userRepository
                .findByEmailIgnoreCase(email)
                .orElse(null);

        Organizer organizer;

        if (existing == null) {
            organizer = new Organizer();
            organizer.setPassword(passwordEncoder.encode("Password123!"));
        } else if (existing instanceof Organizer existingOrganizer) {
            organizer = existingOrganizer;
        } else {
            throw new IllegalStateException(
                    email + " already exists with another user role."
            );
        }

        organizer.setFirstName(firstName);
        organizer.setLastName(lastName);
        organizer.setEmail(email);
        organizer.setCompany(company);
        organizer.setActive(true);
        organizer.setEmailVerified(true);

        return userRepository.save(organizer);
    }

    // EVENTS
    private void createEventIfMissing(
            String title,
            String description,
            String category,
            String location,
            Company company,
            Manager manager,
            int capacity,
            int daysFromNow,
            Organizer... organizers) {

        Event event = eventRepository
                .findFirstByTitle(title)
                .orElseGet(Event::new);

        LocalDateTime start = LocalDateTime.now()
                .plusDays(daysFromNow);

        event.setTitle(title);
        event.setDescription(description);
        event.setObjectives(List.of(new EventObjective("Test objective", "Test objectives for " + title, 0)));
        event.setCategorie(category);
        event.setLocation(location);
        event.setImageUrl(DEFAULT_EVENT_IMAGE);
        event.setStartsAt(start);
        event.setEndsAt(start.plusHours(4));
        event.setCapacity(capacity);
        event.setStatus(Event.EventStatus.PUBLISHED);
        event.setPrivacy(Event.Privacy.PUBLIC);

        // Every event belongs directly to the company
        event.setCompany(company);

        // Exactly one manager per event
        event.setManager(manager);

        // Replace organizer assignments
        event.clearOrganizers();

        for (Organizer organizer : organizers) {
            event.addOrganizer(organizer);
        }

        eventRepository.save(event);
    }
}
