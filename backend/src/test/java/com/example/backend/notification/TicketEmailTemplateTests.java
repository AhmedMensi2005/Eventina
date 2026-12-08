package com.example.backend.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.Properties;

import com.example.backend.ticket.TicketIssuedEvent;

import jakarta.mail.Session;
import jakarta.mail.internet.ContentType;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.mail.javamail.JavaMailSender;

class TicketEmailTemplateTests {
    @Test
    void rendersEscapedDetailsAndConfigurableTicketLinkWithoutRecursiveSubstitution() throws Exception {
        var properties = properties("https://eventina.test/app/", "/my-tickets");
        var template = new TicketEmailTemplate(properties);
        var event = new TicketIssuedEvent(1L, "amira@example.test",
                "Amira <script>alert(1)</script> {{ticketUrl}}", "Design & Technology",
                LocalDateTime.of(2026, 12, 15, 9, 30), "Tunis <Hall A>", "private/token?x=1&y=2");

        var content = template.render(event);

        assertThat(content.html()).contains("Amira &lt;script&gt;alert(1)&lt;/script&gt; {{ticketUrl}}",
                "Design &amp; Technology", "Tunis &lt;Hall A&gt;", "Tuesday, 15 December 2026 at 09:30",
                "View My Ticket", "https://eventina.test/app/my-tickets/private%2Ftoken%3Fx=1&amp;y=2")
                .doesNotContain("<script>");
        assertThat(content.plain()).contains("Design & Technology", "Tunis <Hall A>",
                "View My Ticket: https://eventina.test/app/my-tickets/");
        assertThat(event.toString()).doesNotContain("amira", "private/token");
        assertThat(content.toString()).doesNotContain("private/token");
    }

    @Test
    void sendsUtf8MultipartMessageWithPlainTextAndHtmlThroughMockMailSender() throws Exception {
        JavaMailSender mailSender = Mockito.mock(JavaMailSender.class);
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        var properties = properties("https://eventina.test", "/tickets");
        var sender = new SmtpTicketEmailSender(new SmtpEmailSender(mailSender, properties),
                new TicketEmailTemplate(properties));
        sender.send(event(1L));

        ArgumentCaptor<MimeMessage> message = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(message.capture());
        MimeMessage sent = message.getValue();
        sent.saveChanges();
        assertThat(sent.getFrom()[0].toString()).isEqualTo("tickets@eventina.test");
        assertThat(sent.getAllRecipients()[0].toString()).isEqualTo("participant@example.test");
        assertThat(sent.getSubject()).isEqualTo("Your Eventina registration is approved");
        assertThat(sent.getContentType()).contains("multipart/mixed");
        MimeMultipart mixed = (MimeMultipart) sent.getContent();
        MimeMultipart related = (MimeMultipart) mixed.getBodyPart(0).getContent();
        MimeMultipart alternative = (MimeMultipart) related.getBodyPart(0).getContent();
        assertThat(alternative.getContentType()).startsWith("multipart/alternative");
        assertThat(alternative.getCount()).isEqualTo(2);
        ContentType plainType = new ContentType(alternative.getBodyPart(0).getContentType());
        ContentType htmlType = new ContentType(alternative.getBodyPart(1).getContentType());
        assertThat(plainType.getBaseType()).isEqualTo("text/plain");
        assertThat(htmlType.getBaseType()).isEqualTo("text/html");
        assertThat(plainType.getParameter("charset")).isEqualTo("UTF-8");
        assertThat(htmlType.getParameter("charset")).isEqualTo("UTF-8");
        assertThat((String) alternative.getBodyPart(1).getContent()).contains("View My Ticket",
                "https://eventina.test/tickets/private-ticket-token", "Amira Ben Ali", "Eventina Summit");
    }

    @Test
    void rejectsUnsafeFrontendOriginsAndTicketPaths() {
        assertThatThrownBy(() -> properties("javascript:alert(1)", "/tickets"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> properties("https://user:password@eventina.test", "/tickets"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> properties("https://eventina.test?redirect=other", "/tickets"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> properties("https://eventina.test", "//elsewhere.test"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private EventinaEmailProperties properties(String baseUrl, String path) {
        return new EventinaEmailProperties("tickets@eventina.test", URI.create(baseUrl), path);
    }

    static TicketIssuedEvent event(Long ticketId) {
        return new TicketIssuedEvent(ticketId, "participant@example.test", "Amira Ben Ali", "Eventina Summit",
                LocalDateTime.of(2026, 12, 15, 9, 30), "Tunis Convention Centre", "private-ticket-token");
    }
}
