package com.example.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.user.Admin;
import com.example.backend.user.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:data-initializer;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@Transactional
class DataInitializerTests {

    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EventRepository events;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired EntityManager entityManager;

    @Test
    void changedCompanyEmailDoesNotCreateASecondCompany() {
        // Built by hand: the initializer only runs by itself on the "dev" profile.
        DataInitializer initializer = new DataInitializer(companies, users, events, passwordEncoder);
        initializer.run();

        Company seeded = companies.findAll().get(0);
        Long companyId = seeded.getId();
        seeded.setName("Renamed company");
        seeded.setEmail("new@company.test");
        entityManager.flush();
        entityManager.clear();

        // The next start of the application.
        initializer.run();
        entityManager.flush();
        entityManager.clear();

        assertThat(companies.findAll()).singleElement().satisfies(company -> {
            assertThat(company.getId()).isEqualTo(companyId);
            assertThat(company.getName()).isEqualTo("Renamed company");
            assertThat(company.getEmail()).isEqualTo("new@company.test");
        });
        Admin admin = (Admin) users.findByEmailIgnoreCase("admin@test.com").orElseThrow();
        assertThat(admin.getCompany().getId()).isEqualTo(companyId);
        assertThat(events.findByCompanyId(companyId)).hasSize(2);
    }

    @Test
    void duplicateEventTitlesDoNotBreakTheNextStartup() {
        DataInitializer initializer = new DataInitializer(companies, users, events, passwordEncoder);
        initializer.run();

        Event original = events
                .findFirstByTitle("Tech Innovation Summit")
                .orElseThrow();

        // A manually created event can legitimately share another event's title.
        Event duplicate = new Event();
        duplicate.setTitle(original.getTitle());
        duplicate.setDescription(original.getDescription());
        duplicate.setCategorie(original.getCategorie());
        duplicate.setLocation(original.getLocation());
        duplicate.setStartsAt(original.getStartsAt());
        duplicate.setEndsAt(original.getEndsAt());
        duplicate.setCapacity(original.getCapacity());
        duplicate.setCompany(original.getCompany());
        events.saveAndFlush(duplicate);

        // The next start must reuse one event instead of failing on two matches.
        initializer.run();
        entityManager.flush();
        entityManager.clear();

        assertThat(events.findAll()).hasSize(3);
    }
}
