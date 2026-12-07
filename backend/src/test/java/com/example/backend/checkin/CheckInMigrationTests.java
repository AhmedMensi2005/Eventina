package com.example.backend.checkin;

import static org.assertj.core.api.Assertions.*;

import java.sql.DriverManager;
import java.sql.SQLException;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;

class CheckInMigrationTests {
    @Test
    void additiveMigrationPreservesTicketsAndEnforcesHistoryConstraints() throws Exception {
        String url = System.getProperty("eventina.checkin.migration-url", "jdbc:h2:mem:checkin-migration;MODE=PostgreSQL");
        try (var connection = DriverManager.getConnection(url, url.startsWith("jdbc:postgresql:") ? "postgres" : "sa", "");
                var statement = connection.createStatement()) {
            statement.execute("create table event_registrations (id bigint primary key)");
            statement.execute("create table users (id bigint primary key)");
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/manual/001_create_tickets.sql"));
            statement.execute("insert into event_registrations values (1)");
            statement.execute("insert into users values (2)");
            statement.execute("insert into tickets (registration_id, access_token, qr_token, issued_at) values (1, 'access', 'qr', current_timestamp)");
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/manual/003_create_check_ins.sql"));
            statement.execute("insert into check_ins (ticket_id, performed_by_id, checked_in_at, method) values (1, 2, current_timestamp, 'QR_SCAN')");
            assertThatThrownBy(() -> statement.execute("insert into check_ins (ticket_id, performed_by_id, checked_in_at, method) values (1, 2, current_timestamp, 'MANUAL_CODE')"))
                .isInstanceOf(SQLException.class);
            assertThatThrownBy(() -> statement.execute("insert into check_ins (ticket_id, performed_by_id, checked_in_at, method) values (999, 2, current_timestamp, 'QR_SCAN')"))
                .isInstanceOf(SQLException.class);
            assertThatThrownBy(() -> statement.execute("delete from tickets where id = 1"))
                .isInstanceOf(SQLException.class);
            try (var result = statement.executeQuery("select access_token from tickets where id = 1")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("access");
            }
        }
    }
}
