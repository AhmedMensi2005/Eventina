package com.example.backend.ticket;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import com.example.backend.registration.EventRegistration;
import com.example.backend.registration.EventRegistration.RegistrationStatus;
import com.example.backend.registration.RegistrationRepository;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class TicketServiceTests {

    @Mock TicketRepository tickets;
    @Mock RegistrationRepository registrations;
    @Mock TicketTokenGenerator tokens;
    @Mock ApplicationEventPublisher publisher;
    @InjectMocks TicketService service;

    @Test
    void failedTicketSaveDoesNotPublishEvent(CapturedOutput output) {
        EventRegistration registration = new EventRegistration();
        registration.setId(7L);
        registration.setStatus(RegistrationStatus.CONFIRMED);
        when(registrations.findByIdForUpdate(7L)).thenReturn(Optional.of(registration));
        when(tickets.findByRegistrationId(7L)).thenReturn(Optional.empty());
        when(tokens.generate()).thenReturn("a".repeat(43), "q".repeat(43));
        when(tickets.saveAndFlush(any(Ticket.class)))
            .thenThrow(new DataIntegrityViolationException("Simulated failed save"));

        assertThatThrownBy(() -> service.issueForConfirmedRegistration(7L))
            .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
            .hasMessageContaining("409")
            .hasMessageNotContaining("Simulated failed save");
        verifyNoInteractions(publisher);
        org.assertj.core.api.Assertions.assertThat(output.getAll())
            .contains("Ticket persistence failed for registration id 7")
            .doesNotContain("Simulated failed save");
    }
}
