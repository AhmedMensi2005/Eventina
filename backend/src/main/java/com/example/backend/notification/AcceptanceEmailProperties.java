package com.example.backend.notification;

import java.net.URI;
import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Validated
@ConfigurationProperties("eventina.email")
public record AcceptanceEmailProperties(
        boolean enabled,
        @NotBlank String from,
        URI frontendBaseUrl,
        String ticketPath,
        @Min(1) int maxAttempts,
        Duration initialRetryDelay,
        @Min(1) int batchSize) {

    public AcceptanceEmailProperties {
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
        if (initialRetryDelay == null || initialRetryDelay.isNegative() || initialRetryDelay.isZero()
                || initialRetryDelay.compareTo(Duration.ofDays(1)) > 0) {
            throw new IllegalArgumentException("Initial retry delay must be positive and at most one day");
        }
    }
}
