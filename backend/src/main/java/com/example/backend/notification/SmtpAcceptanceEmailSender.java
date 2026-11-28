package com.example.backend.notification;

import java.nio.charset.StandardCharsets;

import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Component
class SmtpAcceptanceEmailSender implements AcceptanceEmailSender {
    private final JavaMailSender mailSender;
    private final AcceptanceEmailTemplate template;
    private final AcceptanceEmailProperties properties;

    SmtpAcceptanceEmailSender(JavaMailSender mailSender, AcceptanceEmailTemplate template,
            AcceptanceEmailProperties properties) {
        this.mailSender = mailSender;
        this.template = template;
        this.properties = properties;
    }

    @Override
    public void send(AcceptanceEmailDelivery delivery) {
        AcceptanceEmailTemplate.Content content = template.render(delivery);
        MimeMessage message = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setValidateAddresses(true);
            helper.setFrom(properties.from());
            helper.setTo(delivery.getRecipientEmail());
            helper.setSubject("Your Eventina registration is approved");
            helper.setText(content.plain(), content.html());
            mailSender.send(message);
        } catch (MessagingException exception) {
            // Do not propagate MIME content, addresses or tokens in exception messages.
            throw new MailPreparationException("Unable to prepare acceptance email");
        }
    }
}
