package com.example.backend.notification;

import java.net.URI;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.NotBlank;

/**
 * Shared configuration for every Eventina email.
 *
 * <p>Invitations and ticket acceptances both use the same sender address and
 * frontend origin, so they are configured once under {@code eventina.email}.</p>
 */
@Validated
@ConfigurationProperties("eventina.email")
public record EventinaEmailProperties(
        @NotBlank String from,
        URI frontendBaseUrl,
        String ticketPath) {

    public EventinaEmailProperties {
        if (frontendBaseUrl == null || frontendBaseUrl.getHost() == null
                || !("https".equalsIgnoreCase(frontendBaseUrl.getScheme())
                    || "http".equalsIgnoreCase(frontendBaseUrl.getScheme()))
                || frontendBaseUrl.getUserInfo() != null
                || frontendBaseUrl.getRawQuery() != null || frontendBaseUrl.getRawFragment() != null) {
            throw new IllegalArgumentException("Frontend base URL must be an HTTP(S) URL without credentials, query or fragment");
        }
        if (ticketPath == null || !ticketPath.matches("/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+")) {
            throw new IllegalArgumentException("Ticket path must be a relative path such as /tickets without a trailing slash");
        }
    }
}
