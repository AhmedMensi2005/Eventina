package com.example.backend.notification;

import com.example.backend.invitation.Invitation;

/**
 * Sends the email that contains the invitation link.
 *
 * <p>Kept as an interface so tests can replace it with a mock and so the
 * invitation service never talks to SMTP directly.</p>
 */
public interface InvitationEmailSender {

    void send(Invitation invitation, String inviterName);
}
