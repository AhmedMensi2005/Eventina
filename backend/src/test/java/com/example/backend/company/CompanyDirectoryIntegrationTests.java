package com.example.backend.company;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:company-directory;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class CompanyDirectoryIntegrationTests {

    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;

    @Test
    void anonymousListIncludesCompaniesWithoutEventsSortedByNameThenId() throws Exception {
        Company zeta = company("Zeta", "zeta@example.test");
        Company firstAlpha = company("Alpha", "first@example.test");
        Company secondAlpha = company("Alpha", "second@example.test");

        mvc.perform(get("/api/companies/available"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        [
                          {"id": %d, "name": "Alpha"},
                          {"id": %d, "name": "Alpha"},
                          {"id": %d, "name": "Zeta"}
                        ]
                        """.formatted(firstAlpha.getId(), secondAlpha.getId(), zeta.getId()),
                        JsonCompareMode.STRICT));
    }

    @Test
    void anonymousDetailExposesOnlyIdAndName() throws Exception {
        Company company = company("Alpha", "alpha@example.test");

        mvc.perform(get("/api/companies/available/{id}", company.getId()))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"id": %d, "name": "Alpha"}
                        """.formatted(company.getId()), JsonCompareMode.STRICT));
    }

    @Test
    void unknownCompanyReturnsNotFoundWithoutLogin() throws Exception {
        mvc.perform(get("/api/companies/available/{id}", Long.MAX_VALUE))
                .andExpect(status().isNotFound());
    }

    private Company company(String name, String email) {
        Company company = new Company();
        company.setName(name);
        company.setEmail(email);
        return companies.save(company);
    }
}
