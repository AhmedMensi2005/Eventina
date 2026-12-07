package com.example.backend.ticket;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Base64;
import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

class TicketTokenGeneratorTests {

    @Test
    void generatesUrlSafeTokensContaining32RandomBytes() {
        TicketTokenGenerator generator = new TicketTokenGenerator();
        Set<String> generated = new HashSet<>();
        for (int index = 0; index < 1000; index++) {
            String token = generator.generate();
            assertThat(token).matches("[A-Za-z0-9_-]{43}");
            assertThat(Base64.getUrlDecoder().decode(token)).hasSize(32);
            assertThat(generated.add(token)).isTrue();
        }
    }
}
