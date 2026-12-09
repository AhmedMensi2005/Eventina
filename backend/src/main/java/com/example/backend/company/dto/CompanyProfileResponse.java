package com.example.backend.company.dto;

import com.example.backend.company.CompanyCategory;
import com.example.backend.dashboard.CompanyDashboardResponse.State;
import com.example.backend.dashboard.CompanyDashboardResponse.Team;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Everything the company page displays. It holds company details, figures, event titles
 * and the company's own administrators: no participant personal data.
 * "teamMembers" and "team" count active accounts only.
 */
public record CompanyProfileResponse(
        String name,
        String email,
        String logoUrl,
        CompanyCategory category,
        boolean canEdit,
        int events,
        int registrations,
        int liveEvents,
        int teamMembers,
        int inactiveMembers,
        Team team,
        List<Administrator> administrators,
        Map<State, Integer> eventsByState,
        List<RecentEvent> recentEvents) {

    public record Administrator(Long id, String firstName, String lastName, String email) {
    }

    public record RecentEvent(Long id, String title, LocalDateTime startsAt, State state) {
    }
}
