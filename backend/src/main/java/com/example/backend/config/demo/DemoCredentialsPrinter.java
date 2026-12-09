package com.example.backend.config.demo;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Prints a short credentials table: every staff account and one example per participant state. */
@Component
class DemoCredentialsPrinter {

    private static final Logger log = LoggerFactory.getLogger(DemoCredentialsPrinter.class);

    void print(List<DemoAccount> accounts) {
        List<DemoAccount> shown = new ArrayList<>(accounts.stream()
                .filter(account -> !account.role().equals("PARTICIPANT")).toList());
        for (String state : List.of("PENDING", "CONFIRMED with a ticket", "REJECTED")) {
            firstParticipantWith(accounts, state).ifPresent(shown::add);
        }

        StringBuilder table = new StringBuilder("\nDemo accounts (password for all: " + DemoConstants.PASSWORD + ")\n");
        table.append(String.format("%-28s %-12s %s%n", "Company", "Role", "Email"));
        shown.forEach(account -> table.append(String.format("%-28s %-12s %s%n",
                account.company().isEmpty() ? "(participant)" : account.company(),
                account.role(), account.email())));
        table.append(accounts.stream().filter(a -> a.role().equals("PARTICIPANT")).count())
                .append(" participants in total: see demo-accounts.csv at the repository root.");
        log.info(table.toString());
    }

    private Optional<DemoAccount> firstParticipantWith(List<DemoAccount> accounts, String state) {
        return accounts.stream()
                .filter(account -> account.role().equals("PARTICIPANT") && account.notes().contains(state))
                .findFirst();
    }
}
