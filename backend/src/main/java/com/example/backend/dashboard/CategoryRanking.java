package com.example.backend.dashboard;

import com.example.backend.dashboard.CompanyDashboardResponse.CategoryCount;
import java.text.Normalizer;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Counts categories, ignoring capitals, accents and surrounding spaces. */
final class CategoryRanking {

    private static final int SHOWN = 5;

    private CategoryRanking() {
    }

    static List<CategoryCount> of(List<String> categories) {
        return categories.stream()
                .map(String::strip)
                .collect(Collectors.groupingBy(CategoryRanking::key))
                .values().stream()
                .map(spellings -> new CategoryCount(mostFrequent(spellings), spellings.size()))
                .sorted(Comparator.comparingInt(CategoryCount::count).reversed()
                        .thenComparing(CategoryCount::name))
                .limit(SHOWN)
                .toList();
    }

    // Splits "é" into "e" plus an accent mark, then drops the marks.
    private static String key(String category) {
        return Normalizer.normalize(category, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);
    }

    // The label shown is the spelling used most often; ties go to the first in order.
    private static String mostFrequent(List<String> spellings) {
        return spellings.stream()
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
                .entrySet().stream()
                .min(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .orElseThrow()
                .getKey();
    }
}
