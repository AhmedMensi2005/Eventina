package com.example.backend.config.demo;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Entry point of the demo data. It exists only on the "dev" profile and runs once the application
 * is ready, so it always comes after DataInitializer. A failure is logged and never stops startup.
 */
@Component
@Profile("dev")
class DemoDataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final DemoSeedService seedService;
    private final DemoAccountsReader accountsReader;
    private final DemoCredentialsPrinter printer;
    private final DemoAccountsCsvWriter csvWriter;

    DemoDataSeeder(DemoSeedService seedService, DemoAccountsReader accountsReader,
            DemoCredentialsPrinter printer, DemoAccountsCsvWriter csvWriter) {
        this.seedService = seedService;
        this.accountsReader = accountsReader;
        this.printer = printer;
        this.csvWriter = csvWriter;
    }

    @EventListener(ApplicationReadyEvent.class)
    void seedDemoData() {
        try {
            boolean created = seedService.seedIfAbsent();
            log.info(created ? "Demo dataset created." : "Demo dataset already present, nothing to do.");

            List<DemoAccount> accounts = accountsReader.read();
            printer.print(accounts);
            csvWriter.write(accounts).ifPresent(path -> log.info("Demo accounts written to {}", path));
        } catch (Exception exception) {
            log.error("Demo dataset could not be seeded; the application keeps running without it.", exception);
        }
    }
}
