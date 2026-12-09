package com.example.backend.config.demo;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Random;

import org.springframework.stereotype.Component;

import com.example.backend.checkin.CheckIn;
import com.example.backend.checkin.CheckInMethod;
import com.example.backend.checkin.CheckInRepository;
import com.example.backend.event.Event;
import com.example.backend.registration.EventRegistration;
import com.example.backend.ticket.Ticket;
import com.example.backend.user.Organizer;

/**
 * Marks a registration as arrived the way the check-in feature records it: a CheckIn row on the
 * ticket and the registration's checkedInAt (which the dashboards read). Arrival times are
 * Tunisian local time, from 30 minutes before the start to 40 minutes after.
 */
@Component
class DemoCheckInSeeder {

    private final CheckInRepository checkIns;
    private final DemoBackdater backdater;

    DemoCheckInSeeder(CheckInRepository checkIns, DemoBackdater backdater) {
        this.checkIns = checkIns;
        this.backdater = backdater;
    }

    void checkIn(EventRegistration registration, Ticket ticket, LocalDateTime now, Random random) {
        Event event = registration.getEvent();
        LocalDateTime arrival = event.getStartsAt().plusMinutes(random.nextInt(71) - 30);
        if (arrival.isAfter(now.minusMinutes(1))) {
            arrival = now.minusMinutes(1);
        }
        List<Organizer> operators = event.getOrganizers();
        CheckInMethod method = random.nextInt(100) < 85 ? CheckInMethod.QR_SCAN : CheckInMethod.MANUAL_CODE;

        CheckIn checkIn = checkIns.saveAndFlush(
                new CheckIn(ticket, operators.get(random.nextInt(operators.size())), method));
        backdater.checkedInAt(checkIn.getId(), arrival);
        registration.setCheckedInAt(arrival);
    }
}
