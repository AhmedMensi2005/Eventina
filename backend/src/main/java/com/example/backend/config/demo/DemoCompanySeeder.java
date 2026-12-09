package com.example.backend.config.demo;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.config.demo.DemoCompanies.CompanySpec;
import com.example.backend.config.demo.DemoCompanies.Person;
import com.example.backend.user.Admin;
import com.example.backend.user.Manager;
import com.example.backend.user.Organizer;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/** Creates the demo companies with their admin, managers and organizers. */
@Component
class DemoCompanySeeder {

    record SeededCompany(CompanySpec spec, Company company, Admin admin,
            List<Manager> managers, List<Organizer> organizers) {
    }

    private final CompanyRepository companies;
    private final UserRepository users;
    private final DemoPassword password;

    DemoCompanySeeder(CompanyRepository companies, UserRepository users, DemoPassword password) {
        this.companies = companies;
        this.users = users;
        this.password = password;
    }

    List<SeededCompany> seed() {
        return DemoCompanies.all().stream().map(this::seed).toList();
    }

    private SeededCompany seed(CompanySpec spec) {
        Company company = new Company();
        company.setName(spec.name());
        company.setEmail(spec.companyEmail());
        company.setCategory(spec.category());
        companies.save(company);

        Admin admin = new Admin();
        fill(admin, spec.admin(), spec.adminEmail());
        admin.setCompany(company);
        users.save(admin);

        List<Manager> managers = new ArrayList<>();
        for (int i = 0; i < spec.managers().size(); i++) {
            Manager manager = new Manager();
            fill(manager, spec.managers().get(i), spec.staffEmail("manager", i + 1));
            manager.setCompany(company);
            managers.add(users.save(manager));
        }

        List<Organizer> organizers = new ArrayList<>();
        for (int i = 0; i < spec.organizers().size(); i++) {
            Organizer organizer = new Organizer();
            fill(organizer, spec.organizers().get(i), spec.staffEmail("organizer", i + 1));
            organizer.setCompany(company);
            organizers.add(users.save(organizer));
        }
        return new SeededCompany(spec, company, admin, managers, organizers);
    }

    private void fill(User user, Person person, String email) {
        if (users.existsByEmailIgnoreCase(email)) {
            throw new IllegalStateException("Demo account e-mail already used: " + email);
        }
        user.setFirstName(person.firstName());
        user.setLastName(person.lastName());
        user.setEmail(email);
        user.setPassword(password.hash());
        user.setActive(true);
        user.setEmailVerified(true);
    }
}
