package com.example.backend.config.demo;

import java.time.ZoneId;

/** Fixed values shared by the demo seed classes. */
final class DemoConstants {

    /** Same password as the accounts created by DataInitializer. */
    static final String PASSWORD = "Password123!";

    /** Participant accounts all use this e-mail domain, which also identifies them. */
    static final String PARTICIPANT_DOMAIN = "participants.demo";

    /** Existing dev administrator, listed in the accounts report but never modified. */
    static final String LEGACY_ADMIN_EMAIL = "admin@test.com";

    /** Fixed seed: the dataset is identical on every start. */
    static final long RANDOM_SEED = 42L;

    static final ZoneId EVENT_ZONE = ZoneId.of("Africa/Tunis");

    private DemoConstants() {
    }
}
