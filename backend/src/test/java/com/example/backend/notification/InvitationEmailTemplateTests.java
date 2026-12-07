package com.example.backend.notification;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;

import com.example.backend.company.Company;
import com.example.backend.invitation.Invitation;
import com.example.backend.invitation.StaffRole;

import org.junit.jupiter.api.Test;

class InvitationEmailTemplateTests {
    @Test
    void rendersEscapedDetailsAndInvitationLinkWithoutRecursiveSubstitution() throws Exception {
        var properties = properties("https://eventina.test/app/");
        var template = new InvitationEmailTemplate(properties);
        var company = new Company();
        company.setName("Acme <script> & Co");
        var invitation = new Invitation(null, "invitee@example.test", StaffRole.ORGANIZER, company,
                "Ada", "private-token", Instant.now(), Instant.parse("2027-01-15T09:30:00Z"));

        var content = template.render(invitation, "Ada <boss>");

        assertThat(content.html()).contains("Acme &lt;script&gt; &amp; Co", "Ada &lt;boss&gt;", "organizer",
                "https://eventina.test/app/invitation/private-token", "Create your account")
                .doesNotContain("<script>");
        assertThat(content.plain()).contains("Acme <script> & Co", "Ada <boss>", "organizer",
                "https://eventina.test/app/invitation/private-token", "2027-01-15T09:30:00Z");
        assertThat(content.toString()).doesNotContain("private-token");
    }

    private AcceptanceEmailProperties properties(String baseUrl) {
        return new AcceptanceEmailProperties(true, "eventina.mail@gmail.com", URI.create(baseUrl), "/ticket",
                5, Duration.ofMinutes(1), 20);
    }
}
