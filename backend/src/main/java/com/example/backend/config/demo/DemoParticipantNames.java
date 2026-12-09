package com.example.backend.config.demo;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

import com.example.backend.config.demo.DemoCompanies.Person;

/** Fictional Tunisian participant names. */
final class DemoParticipantNames {

    private static final List<Person> ALL = List.of(
            new Person("Amine", "Trabelsi"), new Person("Yasmine", "Ben Salah"),
            new Person("Mehdi", "Gharbi"), new Person("Sarra", "Mejri"),
            new Person("Oussama", "Chebbi"), new Person("Ines", "Bouazizi"),
            new Person("Hamza", "Ayadi"), new Person("Rim", "Jaziri"),
            new Person("Aymen", "Karoui"), new Person("Mouna", "Zribi"),
            new Person("Skander", "Maatoug"), new Person("Dorra", "Ben Amor"),
            new Person("Fedi", "Ouerghi"), new Person("Nour", "Belhaj"),
            new Person("Rached", "Triki"), new Person("Wafa", "Souissi"),
            new Person("Zied", "Hammami"), new Person("Chaima", "Dhouib"),
            new Person("Khalil", "Msakni"), new Person("Lina", "Abidi"),
            new Person("Takoua", "Bejaoui"), new Person("Houssem", "Agrebi"),
            new Person("Salma", "Nasri"), new Person("Ayoub", "Ben Youssef"),
            new Person("Meriem", "Boughanmi"), new Person("Taha", "Saidi"),
            new Person("Cyrine", "Ferjani"), new Person("Nizar", "Mabrouk"),
            new Person("Asma", "Bouslama"), new Person("Iheb", "Tounsi"),
            new Person("Hajer", "Cherif"), new Person("Chedly", "Kacem"),
            new Person("Amira", "Latrach"), new Person("Seif Eddine", "Rouis"),
            new Person("Ghofrane", "Mzoughi"), new Person("Anouar", "Brahmi"),
            new Person("Eya", "Selmi"), new Person("Bassem", "Khalfallah"),
            new Person("Farah", "Ben Ammar"), new Person("Radhouane", "Guesmi"));

    static List<Person> all() {
        return ALL;
    }

    /** firstname.lastname@participants.demo, without accents or spaces. */
    static String emailOf(Person person) {
        return plain(person.firstName()) + "." + plain(person.lastName())
                + "@" + DemoConstants.PARTICIPANT_DOMAIN;
    }

    private static String plain(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD)
                .replaceAll("[^A-Za-z]", "")
                .toLowerCase(Locale.ROOT);
    }

    private DemoParticipantNames() {
    }
}
