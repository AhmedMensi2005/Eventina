package com.example.backend.invitation;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.invitation.dto.AcceptInvitationRequest;
import com.example.backend.invitation.dto.InvitationDetailsResponse;
import com.example.backend.invitation.dto.InvitationResponse;
import com.example.backend.invitation.dto.InviteUserRequest;
import com.example.backend.user.dto.AuthUserResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/invitations")
public class InvitationController {

    private final InvitationService invitationService;

    public InvitationController(InvitationService invitationService) {
        this.invitationService = invitationService;
    }

    /** Authenticated admins/managers create an invitation. */
    @PostMapping
    public ResponseEntity<InvitationResponse> invite(
            @Valid @RequestBody InviteUserRequest request) {
        InvitationResponse response = invitationService.invite(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /** Public endpoint used by the invitation page to show the invitation. */
    @GetMapping("/validate")
    public InvitationDetailsResponse validate(@RequestParam String token) {
        return invitationService.validate(token);
    }

    /** Public endpoint used by the invitation page to create the account. */
    @PostMapping("/accept")
    public AuthUserResponse accept(
            @Valid @RequestBody AcceptInvitationRequest request) {
        return invitationService.accept(request);
    }
}
