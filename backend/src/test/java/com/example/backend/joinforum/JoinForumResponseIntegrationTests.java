package com.example.backend.joinforum;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.event.Event;
import com.example.backend.event.EventRepository;
import com.example.backend.user.Manager;
import com.example.backend.user.UserRepository;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:join-forum-response;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class JoinForumResponseIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EventRepository events;
    @Autowired JoinForumRepository forums;

    @Test
    void theJoinFormOfAnEventHoldsNoManagerOrganizerOrCompanyData() throws Exception {
        Company company = new Company();
        company.setName("Secret company name");
        companies.saveAndFlush(company);
        Manager manager = new Manager();
        manager.setCompany(company);
        manager.setFirstName("Private");
        manager.setLastName("Manager");
        manager.setEmail("private.manager@example.test");
        manager.setPassword("unused-test-password");
        users.saveAndFlush(manager);

        Event event = new Event();
        event.setCompany(company);
        event.setManager(manager);
        event.setTitle("Forum test");
        event.setDescription("Test");
        event.setCategorie("Technology");
        event.setLocation("Tunis");
        event.setCapacity(10);
        event.setStartsAt(LocalDateTime.of(2027, 1, 15, 9, 0));
        event.setEndsAt(LocalDateTime.of(2027, 1, 15, 13, 0));
        events.saveAndFlush(event);
        JoinForum forum = new JoinForum();
        forum.setTitle("Registration form");
        forum.setEvent(event);
        forums.saveAndFlush(forum);

        String body = mvc.perform(get("/join-forums/event/{id}", event.getId())
                        .with(jwt().jwt(token -> token.subject("sam@example.test"))
                                .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(forum.getId()))
                .andExpect(jsonPath("$.title").value("Registration form"))
                .andExpect(jsonPath("$.event.id").value(event.getId()))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("manager", "Manager", "organizers", "Secret company name", "password",
                "private.manager");
    }
}
