package com.example.backend.checkin;

import java.math.BigDecimal;

public record CheckInStats(Long eventId, long totalEligibleParticipants, long totalCheckedInParticipants,
    long eligibleCheckedInParticipants, long remainingEligibleParticipants, BigDecimal attendancePercentage) { }
