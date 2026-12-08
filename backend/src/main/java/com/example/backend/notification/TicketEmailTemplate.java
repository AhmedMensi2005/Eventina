package com.example.backend.notification;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriUtils;

import com.example.backend.ticket.TicketIssuedEvent;

/** Renders the registration-approved email for a newly issued ticket. */
@Component
class TicketEmailTemplate {
    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\{([a-zA-Z]+)\\}\\}");
    private static final DateTimeFormatter EVENT_DATE = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy 'at' HH:mm", Locale.ENGLISH);
    private final String template;
    private final EventinaEmailProperties properties;

    TicketEmailTemplate(EventinaEmailProperties properties) throws IOException {
        this.properties = properties;
        template = new ClassPathResource("templates/email/registration-accepted.html")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    EmailContent render(TicketIssuedEvent event) {
        String base = properties.frontendBaseUrl().toASCIIString().replaceAll("/+$", "");
        String ticketUrl = base + properties.ticketPath() + "/"
                + UriUtils.encodePathSegment(event.accessToken(), StandardCharsets.UTF_8);
        String date = EVENT_DATE.format(event.eventDate());
        Map<String, String> values = Map.of(
                "participantName", event.participantName(),
                "eventTitle", event.eventTitle(),
                "eventDate", date,
                "location", event.location(),
                "ticketUrl", ticketUrl);
        // A single substitution pass also prevents user data from becoming template syntax.
        Matcher matcher = PLACEHOLDER.matcher(template);
        String html = matcher.replaceAll(match -> Matcher.quoteReplacement(
                HtmlUtils.htmlEscape(values.get(match.group(1)), StandardCharsets.UTF_8.name())));
        String plain = "Hello " + event.participantName() + ",\n\n"
                + "Your registration for " + event.eventTitle() + " has been approved.\n"
                + "Date: " + date + "\nLocation: " + event.location()
                + "\n\nView My Ticket: " + ticketUrl
                + "\n\nPlease keep this link private and sign in to Eventina to view your ticket.\nThe Eventina Team";
        return new EmailContent(plain, html);
    }
}
