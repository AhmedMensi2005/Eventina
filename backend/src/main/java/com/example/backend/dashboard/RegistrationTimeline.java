package com.example.backend.dashboard;

import com.example.backend.dashboard.DashboardResponse.RegistrationsOverTime;
import com.example.backend.dashboard.DashboardResponse.TimeBucket;
import java.time.LocalDateTime;
import java.time.YearMonth;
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

    // Monthly buckets, starting on the first day of each month. The last one is the current month.
    static List<TimeBucket> lastMonths(List<LocalDateTime> times, LocalDateTime now, int size) {
        Map<YearMonth, Long> counts = times.stream()
                .collect(Collectors.groupingBy(YearMonth::from, Collectors.counting()));
        YearMonth first = YearMonth.from(now).minusMonths(size - 1);
        return IntStream.range(0, size)
                .mapToObj(first::plusMonths)
                .map(month -> new TimeBucket(
                        month.atDay(1).atStartOfDay(), counts.getOrDefault(month, 0L).intValue()))
                .toList();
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
