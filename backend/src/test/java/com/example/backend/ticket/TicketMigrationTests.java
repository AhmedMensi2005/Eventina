package com.example.backend.ticket;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.DriverManager;
import java.sql.SQLException;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;

class TicketMigrationTests {

    @Test
    void manualMigrationCreatesTicketTableWithRegistrationForeignKey() throws Exception {
        try (var connection = DriverManager.getConnection("jdbc:h2:mem:ticket-migration;MODE=PostgreSQL");
             var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE event_registrations (id BIGINT PRIMARY KEY)");
            ScriptUtils.executeSqlScript(connection,
                new ClassPathResource("db/manual/001_create_tickets.sql"));
            statement.execute("INSERT INTO event_registrations (id) VALUES (1)");
            statement.execute("""
                INSERT INTO tickets (registration_id, access_token, qr_token, issued_at)
                VALUES (1, 'access', 'qr', CURRENT_TIMESTAMP)
                """);
            try (var result = statement.executeQuery("SELECT COUNT(*) FROM tickets")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(1);
            }
            assertThatThrownBy(() -> statement.execute("""
                INSERT INTO tickets (registration_id, access_token, qr_token, issued_at)
                VALUES (999, 'other-access', 'other-qr', CURRENT_TIMESTAMP)
                """))
                .isInstanceOf(SQLException.class);
        }
    }
}
