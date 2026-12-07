package com.example.backend.notification;

import java.nio.charset.StandardCharsets;

import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import com.example.backend.invitation.Invitation;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

/**
 * Sends the invitation email directly through the configured SMTP account.
 *
 * <p>Mirrors {@link SmtpAcceptanceEmailSender}: the same {@code MAIL_FROM}
 * sender, the same UTF-8 multipart plain-text + HTML message, and the same
 * template component. Unlike ticket emails there is no outbox and no retry:
 * this is a single, synchronous send. If it fails, the exception propagates
 * and the invitation transaction is rolled back.</p>
 */
@Component
class SmtpInvitationEmailSender implements InvitationEmailSender {

    private final JavaMailSender mailSender;
    private final InvitationEmailTemplate template;
    private final AcceptanceEmailProperties properties;

    SmtpInvitationEmailSender(
            JavaMailSender mailSender,
            InvitationEmailTemplate template,
            AcceptanceEmailProperties properties) {
        this.mailSender = mailSender;
        this.template = template;
        this.properties = properties;
    }

    @Override
    public void send(Invitation invitation, String inviterName) {
        InvitationEmailTemplate.Content content = template.render(invitation, inviterName);

        MimeMessage message = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setValidateAddresses(true);
            helper.setFrom(properties.from());
            helper.setTo(invitation.getEmail());
            helper.setSubject("You're invited to join " + invitation.getCompany().getName() + " on Eventina");
            helper.setText(content.plain(), content.html());
            mailSender.send(message);
        } catch (MessagingException exception) {
            // Do not propagate MIME content, addresses or tokens in exception messages.
            throw new MailPreparationException("Unable to prepare invitation email");
        }
    }
}
