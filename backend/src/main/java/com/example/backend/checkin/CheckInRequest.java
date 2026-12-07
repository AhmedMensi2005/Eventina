package com.example.backend.checkin;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record CheckInRequest(
    @NotNull @Pattern(regexp = "[A-Za-z0-9_-]{43}") String ticketCode,
    @NotNull CheckInMethod method
) {
    // Never print admission credentials in logs or exception diagnostics.
    @Override public String toString() { return "CheckInRequest[method=" + method + "]"; }
}
