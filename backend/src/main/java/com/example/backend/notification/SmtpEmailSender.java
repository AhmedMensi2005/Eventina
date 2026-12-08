package com.example.backend.notification;

import java.nio.charset.StandardCharsets;

import org.springframework.mail.MailException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

/**
 * Single SMTP boundary for all Eventina emails.
 *
 * <p>Both invitations and ticket acceptances call this component, so they share
 * the configured sender address, UTF-8 multipart format, timeouts and error
 * handling. Callers decide the subject, recipient and rendered content.</p>
 */
@Component
class SmtpEmailSender {

    private final JavaMailSender mailSender;
    private final EventinaEmailProperties properties;

    SmtpEmailSender(JavaMailSender mailSender, EventinaEmailProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    void send(String to, String subject, EmailContent content) {
        MimeMessage message = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setValidateAddresses(true);
            helper.setFrom(properties.from());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(content.plain(), content.html());
            mailSender.send(message);
        } catch (MessagingException exception) {
            // Do not propagate MIME content, addresses or tokens in exception messages.
            throw new MailPreparationException("Unable to prepare email");
        } catch (MailException exception) {
            // SMTP failures may include recipient addresses or message content.
            throw new org.springframework.mail.MailSendException("Unable to send email");
        }
    }
}
