package com.example.backend.checkin;

import java.time.Instant;
import java.time.LocalDateTime;

import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.ticket.Ticket;
import com.example.backend.user.User;

public record CheckInResponse(
    Long eventId, Long ticketId, Long registrationId, RegistrationStatus registrationStatus,
    LocalDateTime registeredAt, String ticketStatus, Participant participant, Attendance checkIn
) {
    public record Participant(Long id, String firstName, String lastName, String fullName, String email) { }
    public record Operator(Long id, String fullName) { }
    public record Attendance(Long id, Instant checkedInAt, CheckInMethod method, Operator performedBy) {
        static Attendance from(CheckIn attendance) {
            if (attendance == null) return null;
            User operator = attendance.getPerformedBy();
            return new Attendance(attendance.getId(), attendance.getCheckedInAt(), attendance.getMethod(),
                new Operator(operator.getId(), fullName(operator)));
        }
    }

    static CheckInResponse from(Ticket ticket, CheckIn attendance) {
        var registration = ticket.getRegistration();
        User participant = registration.getUser();
        return new CheckInResponse(registration.getEvent().getId(), ticket.getId(), registration.getId(),
            registration.getStatus(), registration.getRegisteredAt(), attendance == null ? "VALID" : "CHECKED_IN",
            new Participant(participant.getId(), participant.getFirstName(), participant.getLastName(),
                fullName(participant), participant.getEmail()), Attendance.from(attendance));
    }

    private static String fullName(User user) { return user.getFirstName() + " " + user.getLastName(); }
}
