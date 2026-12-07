package com.example.backend.notification;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriUtils;

import com.example.backend.invitation.Invitation;

/**
 * Renders the invitation email from the shared HTML template.
 *
 * <p>This mirrors {@link AcceptanceEmailTemplate}: one classpath template,
 * a single substitution pass, and an escaped HTML body plus a plain-text
 * alternative. The invitation URL is built from the same
 * {@code eventina.email.frontend-base-url} used by ticket emails.</p>
 */
@Component
class InvitationEmailTemplate {
    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\{([a-zA-Z]+)\\}\\}");
    private final String template;
    private final AcceptanceEmailProperties properties;

    InvitationEmailTemplate(AcceptanceEmailProperties properties) throws IOException {
        this.properties = properties;
        template = new ClassPathResource("templates/email/invitation.html")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    Content render(Invitation invitation, String inviterName) {
        String base = properties.frontendBaseUrl().toASCIIString().replaceAll("/+$", "");
        String invitationUrl = base + "/invitation/"
                + UriUtils.encodePathSegment(invitation.getToken(), StandardCharsets.UTF_8);
        String companyName = invitation.getCompany().getName();
        String roleLabel = invitation.getRole().name().toLowerCase(Locale.ENGLISH);
        String expiresAt = invitation.getExpiresAt().toString();
        Map<String, String> values = Map.of(
                "inviterName", inviterName,
                "companyName", companyName,
                "roleLabel", roleLabel,
                "invitationUrl", invitationUrl,
                "expiresAt", expiresAt);
        // A single substitution pass also prevents user data from becoming template syntax.
        Matcher matcher = PLACEHOLDER.matcher(template);
        String html = matcher.replaceAll(match -> Matcher.quoteReplacement(
                HtmlUtils.htmlEscape(values.get(match.group(1)), StandardCharsets.UTF_8.name())));
        String plain = "Hello,\n\n"
                + inviterName + " invited you to join " + companyName + " on Eventina as " + roleLabel + ".\n\n"
                + "Open this link to create your account:\n" + invitationUrl
                + "\n\nThis link expires on " + expiresAt + "."
                + "\n\nIf you were not expecting this invitation, you can ignore this email."
                + "\n\nThe Eventina Team";
        return new Content(plain, html);
    }

    record Content(String plain, String html) {
        @Override
        public String toString() { return "InvitationEmailContent[redacted]"; }
    }
}
