package com.example.backend.config.demo;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.company.CompanyRepository;
import com.example.backend.config.demo.DemoCompanySeeder.SeededCompany;
import com.example.backend.config.demo.DemoEventSeeder.SeededEvent;
import com.example.backend.config.demo.DemoJoinFormSeeder.SeededQuestion;
import com.example.backend.user.Participant;

/**
 * Seeds the whole demo dataset in one transaction, once.
 *
 * <p>The marker is the first demo company's e-mail: when it exists nothing is written, so a
 * restart never duplicates data and a failure never leaves half a dataset behind. Existing
 * users, events and registrations are never read for update or modified.</p>
 */
@Service
public class DemoSeedService {

    private final CompanyRepository companies;
    private final DemoCompanySeeder companySeeder;
    private final DemoParticipantSeeder participantSeeder;
    private final DemoEventSeeder eventSeeder;
    private final DemoScheduleSeeder scheduleSeeder;
    private final DemoJoinFormSeeder joinFormSeeder;
    private final DemoRegistrationSeeder registrationSeeder;

    DemoSeedService(CompanyRepository companies, DemoCompanySeeder companySeeder,
            DemoParticipantSeeder participantSeeder, DemoEventSeeder eventSeeder,
            DemoScheduleSeeder scheduleSeeder, DemoJoinFormSeeder joinFormSeeder,
            DemoRegistrationSeeder registrationSeeder) {
        this.companies = companies;
        this.companySeeder = companySeeder;
        this.participantSeeder = participantSeeder;
        this.eventSeeder = eventSeeder;
        this.scheduleSeeder = scheduleSeeder;
        this.joinFormSeeder = joinFormSeeder;
        this.registrationSeeder = registrationSeeder;
    }

    /** @return true when the dataset was created, false when it was already there. */
    @Transactional
    public boolean seedIfAbsent() {
        if (companies.findByEmail(DemoCompanies.markerEmail()).isPresent()) {
            return false;
        }
        List<SeededCompany> seededCompanies = companySeeder.seed();
        List<Participant> participants = participantSeeder.seed();
        List<SeededEvent> events = eventSeeder.seed(seededCompanies);
        scheduleSeeder.seed(events);
        Map<Long, List<SeededQuestion>> forms = joinFormSeeder.seed(events);
        registrationSeeder.seed(events, forms, participants);
        return true;
    }
}
