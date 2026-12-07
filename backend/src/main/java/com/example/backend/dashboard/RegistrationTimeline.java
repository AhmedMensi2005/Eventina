package com.example.backend.dashboard;

import com.example.backend.dashboard.DashboardResponse.RegistrationsOverTime;
import com.example.backend.dashboard.DashboardResponse.TimeBucket;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/** Groups registration times into the hourly and daily buckets of the line chart. */
final class RegistrationTimeline {

    private RegistrationTimeline() {
    }

    static RegistrationsOverTime of(List<LocalDateTime> registrationTimes, LocalDateTime now) {
        return new RegistrationsOverTime(
                buckets(registrationTimes, now, ChronoUnit.HOURS, 24),
                buckets(registrationTimes, now, ChronoUnit.DAYS, 7),
                buckets(registrationTimes, now, ChronoUnit.DAYS, 30));
    }

    // The last bucket is the current hour or day.
    private static List<TimeBucket> buckets(
            List<LocalDateTime> times, LocalDateTime now, ChronoUnit unit, int size) {
        Map<LocalDateTime, Long> counts = times.stream()
                .collect(Collectors.groupingBy(time -> time.truncatedTo(unit), Collectors.counting()));
        LocalDateTime first = now.truncatedTo(unit).minus(size - 1, unit);

        return IntStream.range(0, size)
                .mapToObj(index -> first.plus(index, unit))
                .map(start -> new TimeBucket(start, counts.getOrDefault(start, 0L).intValue()))
                .toList();
    }
}
