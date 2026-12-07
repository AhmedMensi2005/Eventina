package com.example.backend.ticket;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping("/{accessToken}")
    public ResponseEntity<TicketResponse> getByAccessToken(@PathVariable String accessToken,
                                                         Authentication authentication) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(ticketService.getByAccessToken(accessToken, authentication));
    }
}
