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

@Component
class AcceptanceEmailTemplate {
    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\{([a-zA-Z]+)\\}\\}");
    private static final DateTimeFormatter EVENT_DATE = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy 'at' HH:mm", Locale.ENGLISH);
    private final String template;
    private final AcceptanceEmailProperties properties;

    AcceptanceEmailTemplate(AcceptanceEmailProperties properties) throws IOException {
        this.properties = properties;
        template = new ClassPathResource("templates/email/registration-accepted.html")
                .getContentAsString(StandardCharsets.UTF_8);
    }

    Content render(AcceptanceEmailDelivery delivery) {
        String base = properties.frontendBaseUrl().toASCIIString().replaceAll("/+$", "");
        String ticketUrl = base + properties.ticketPath() + "/"
                + UriUtils.encodePathSegment(delivery.getAccessToken(), StandardCharsets.UTF_8);
        String date = EVENT_DATE.format(delivery.getEventDate());
        Map<String, String> values = Map.of(
                "participantName", delivery.getParticipantName(),
                "eventTitle", delivery.getEventTitle(),
                "eventDate", date,
                "location", delivery.getLocation(),
                "ticketUrl", ticketUrl);
        // A single substitution pass also prevents user data from becoming template syntax.
        Matcher matcher = PLACEHOLDER.matcher(template);
        String html = matcher.replaceAll(match -> Matcher.quoteReplacement(
                HtmlUtils.htmlEscape(values.get(match.group(1)), StandardCharsets.UTF_8.name())));
        String plain = "Hello " + delivery.getParticipantName() + ",\n\n"
                + "Your registration for " + delivery.getEventTitle() + " has been approved.\n"
                + "Date: " + date + "\nLocation: " + delivery.getLocation()
                + "\n\nView My Ticket: " + ticketUrl
                + "\n\nPlease keep this link private and sign in to Eventina to view your ticket.\nThe Eventina Team";
        return new Content(plain, html);
    }

    record Content(String plain, String html) {
        @Override
        public String toString() { return "AcceptanceEmailContent[redacted]"; }
    }
}
