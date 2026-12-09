package com.example.backend.schedule;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:public-schedule;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class PublicScheduleIntegrationTests {
    private static final String PUBLIC = "/api/events/available/{id}/schedule";

    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;
    @Autowired EventRepository events;
    @Autowired ScheduleItemRepository items;

    private Event published;
    private Event draft;
    private Event privateEvent;

    @BeforeEach
    void setUp() {
        Company company = new Company();
        company.setName("Acme");
        companies.saveAndFlush(company);

        published = event(company, Event.EventStatus.PUBLISHED, Event.Privacy.PUBLIC);
        draft = event(company, Event.EventStatus.DRAFT, Event.Privacy.PUBLIC);
        privateEvent = event(company, Event.EventStatus.PUBLISHED, Event.Privacy.PRIVATE);
        item(published, "Closing", 14);
        item(published, "Opening", 9);
        item(draft, "Secret draft", 9);
        item(privateEvent, "Secret private", 9);
    }

    @Test
    void visitorsReadThePublishedScheduleInTimeOrderWithoutAnyEventData() throws Exception {
        String body = mvc.perform(get(PUBLIC, published.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Opening"))
                .andExpect(jsonPath("$[1].title").value("Closing"))
                .andExpect(jsonPath("$[0].startsAt").isNotEmpty())
                .andExpect(jsonPath("$[0].description").value("Details of Opening"))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("event", "manager", "organizers", "company");
    }

    @Test
    void draftPrivateAndUnknownEventsLookMissing() throws Exception {
        mvc.perform(get(PUBLIC, draft.getId())).andExpect(status().isNotFound());
        mvc.perform(get(PUBLIC, privateEvent.getId())).andExpect(status().isNotFound());
        mvc.perform(get(PUBLIC, 999999)).andExpect(status().isNotFound());
    }

    @Test
    void theStaffScheduleStillNeedsASignedInUser() throws Exception {
        mvc.perform(get("/api/events/{id}/schedule", published.getId())).andExpect(status().isUnauthorized());
    }

    private Event event(Company company, Event.EventStatus status, Event.Privacy privacy) {
        Event event = new Event();
        event.setCompany(company);
        event.setTitle("Public schedule test");
        event.setDescription("Test");
        event.setCategorie("Technology");
        event.setLocation("Tunis");
        event.setCapacity(10);
        event.setStatus(status);
        event.setPrivacy(privacy);
        event.setStartsAt(LocalDateTime.of(2027, 1, 15, 8, 0));
        event.setEndsAt(LocalDateTime.of(2027, 1, 15, 18, 0));
        return events.saveAndFlush(event);
    }

    private void item(Event event, String title, int hour) {
        ScheduleItem item = new ScheduleItem();
        item.setEvent(event);
        item.setTitle(title);
        item.setDescription("Details of " + title);
        item.setStartsAt(LocalDateTime.of(2027, 1, 15, hour, 0));
        item.setEndsAt(LocalDateTime.of(2027, 1, 15, hour + 1, 0));
        items.saveAndFlush(item);
    }
}
