package com.example.backend.config.demo;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

/** Writes demo-accounts.csv at the repository root (the first parent folder holding a .git entry). */
@Component
public class DemoAccountsCsvWriter {

    static final String FILE_NAME = "demo-accounts.csv";
    private static final String HEADER = "company,company_category,role,full_name,email,password,notes";

    /** @return the file written, or empty when no repository root was found (for example in a container). */
    public Optional<Path> write(List<DemoAccount> accounts) throws IOException {
        Optional<Path> root = repositoryRoot(Path.of("").toAbsolutePath());
        if (root.isEmpty()) {
            return Optional.empty();
        }
        Path target = root.get().resolve(FILE_NAME);
        Files.writeString(target, toCsv(accounts), StandardCharsets.UTF_8);
        return Optional.of(target);
    }

    static String toCsv(List<DemoAccount> accounts) {
        // The byte order mark lets spreadsheet programs read the accents correctly.
        return "﻿" + HEADER + "\n" + accounts.stream()
                .map(a -> List.of(a.company(), a.companyCategory(), a.role(), a.fullName(),
                        a.email(), a.password(), a.notes()).stream()
                        .map(DemoAccountsCsvWriter::escape)
                        .collect(Collectors.joining(",")))
                .collect(Collectors.joining("\n")) + "\n";
    }

    private static String escape(String value) {
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    static Optional<Path> repositoryRoot(Path start) {
        for (Path dir = start; dir != null; dir = dir.getParent()) {
            if (Files.exists(dir.resolve(".git"))) {
                return Optional.of(dir);
            }
        }
        return Optional.empty();
    }
}
