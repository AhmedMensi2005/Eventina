package com.example.backend.config.demo;

import java.util.List;

import com.example.backend.company.CompanyCategory;

/** Fictional demo companies and their staff. */
final class DemoCompanies {

    record Person(String firstName, String lastName) {
    }

    record CompanySpec(
            String name,
            String slug,
            CompanyCategory category,
            Person admin,
            List<Person> managers,
            List<Person> organizers) {

        /** Unique company e-mail; the first company's one is the "already seeded" marker. */
        String companyEmail() {
            return "contact@" + slug + ".demo";
        }

        String staffEmail(String role, int number) {
            return role + number + "@" + slug + ".demo";
        }

        String adminEmail() {
            return "admin@" + slug + ".demo";
        }
    }

    private static final List<CompanySpec> ALL = List.of(
            new CompanySpec("Atlas Labs", "atlaslabs", CompanyCategory.STARTUP,
                    new Person("Sami", "Jebali"),
                    List.of(new Person("Rania", "Mekki")),
                    List.of(new Person("Walid", "Ferchichi"), new Person("Ons", "Gharbi"))),
            new CompanySpec("Club Sfax Entrepreneurs", "clubsfax", CompanyCategory.CLUB,
                    new Person("Hichem", "Kammoun"),
                    List.of(new Person("Nadia", "Chaabane"), new Person("Fares", "Zouari")),
                    List.of(new Person("Ahmed", "Louati"), new Person("Mariem", "Sellami"),
                            new Person("Bilel", "Hamdi"))),
            new CompanySpec("Carthage Digital Group", "carthagedigital", CompanyCategory.ENTREPRISE,
                    new Person("Leila", "Ben Romdhane"),
                    List.of(new Person("Karim", "Dridi"), new Person("Sonia", "Haddad")),
                    List.of(new Person("Anis", "Bouzid"), new Person("Ghada", "Tlili"),
                            new Person("Marwen", "Jlassi"))),
            new CompanySpec("Association Jasmin Culture", "jasminculture", CompanyCategory.ASSOCIATION,
                    new Person("Fatma", "Khelifi"),
                    List.of(new Person("Slim", "Ayari")),
                    List.of(new Person("Emna", "Rekik"), new Person("Yosr", "Mansouri"))));

    static List<CompanySpec> all() {
        return ALL;
    }

    static String markerEmail() {
        return ALL.get(0).companyEmail();
    }

    private DemoCompanies() {
    }
}
