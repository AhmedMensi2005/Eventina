package com.example.backend.event;

import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

/** Builds the optional predicates used to search events. */
public final class EventSpecifications {

    private EventSpecifications() {
    }

    public static Specification<Event> from(EventSearchCriteria criteria) {
        Specification<Event> specification = (root, query, builder) -> builder.conjunction();

        if (criteria.search() != null && !criteria.search().isBlank()) {
            String pattern = "%" + escapeLike(criteria.search().trim().toLowerCase(Locale.ROOT)) + "%";
            specification = specification.and((root, query, builder) -> builder.or(
                    builder.like(builder.lower(root.get("title")), pattern, '\\'),
                    builder.like(builder.lower(root.get("location")), pattern, '\\'),
                    builder.like(builder.lower(root.get("categorie")), pattern, '\\')));
        }

        if (criteria.category() != null && !criteria.category().isBlank()) {
            String category = criteria.category().trim().toLowerCase(Locale.ROOT);
            specification = specification.and((root, query, builder) ->
                    builder.equal(builder.lower(root.get("categorie")), category));
        }

        if (criteria.status() != null) {
            specification = specification.and((root, query, builder) ->
                    builder.equal(root.get("status"), criteria.status()));
        }

        if (criteria.dateFrom() != null) {
            specification = specification.and((root, query, builder) ->
                    builder.greaterThanOrEqualTo(root.get("startsAt"), criteria.dateFrom()));
        }

        if (criteria.dateTo() != null) {
            specification = specification.and((root, query, builder) ->
                    builder.lessThanOrEqualTo(root.get("startsAt"), criteria.dateTo()));
        }

        if (criteria.endsBefore() != null) {
            specification = specification.and((root, query, builder) ->
                    builder.lessThan(root.get("endsAt"), criteria.endsBefore()));
        }

        return specification;
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
