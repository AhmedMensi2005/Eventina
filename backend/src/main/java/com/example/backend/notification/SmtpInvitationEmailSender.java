package com.example.backend.notification;

import org.springframework.stereotype.Component;

import com.example.backend.invitation.Invitation;

/**
 * Sends the invitation email through the shared Eventina SMTP account.
 *
 * <p>Delivery is a single synchronous send inside the invitation transaction.
 * If it fails, the exception propagates and the pending account and invitation
 * are rolled back so the admin can retry cleanly.</p>
 */
@Component
class SmtpInvitationEmailSender implements InvitationEmailSender {

    private final SmtpEmailSender sender;
    private final InvitationEmailTemplate template;

    SmtpInvitationEmailSender(SmtpEmailSender sender, InvitationEmailTemplate template) {
        this.sender = sender;
        this.template = template;
    }

    @Override
    public void send(Invitation invitation, String inviterName) {
        EmailContent content = template.render(invitation, inviterName);
        sender.send(invitation.getEmail(),
                "You're invited to join " + invitation.getCompany().getName() + " on Eventina",
                content);
    }
}
