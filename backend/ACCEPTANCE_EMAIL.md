# Eventina email setup

Invitations and ticket acceptance emails share one Eventina SMTP account and one synchronous send path. Configure the account in the untracked local `.env` file; never commit credentials or paste them into chat.

## How sending works

- [SmtpEmailSender](src/main/java/com/example/backend/notification/SmtpEmailSender.java) is the only SMTP boundary. It builds a UTF-8 multipart message with a plain-text alternative and an HTML body, and sends it from `MAIL_FROM`.
- [SmtpInvitationEmailSender](src/main/java/com/example/backend/notification/SmtpInvitationEmailSender.java) renders [invitation.html](src/main/resources/templates/email/invitation.html).
- [SmtpTicketEmailSender](src/main/java/com/example/backend/notification/SmtpTicketEmailSender.java) renders [registration-accepted.html](src/main/resources/templates/email/registration-accepted.html) when a new ticket is issued.
- Delivery is synchronous inside the surrounding transaction. If SMTP fails, the exception propagates and the invitation, approval and ticket are rolled back so the admin can retry cleanly.
- `TicketIssuedEmailListener` validates the event before sending. Repeated approvals return the existing ticket and do not publish a second event, so they do not send another email.

The previous outbox table `acceptance_email_deliveries` is no longer read or written. Existing rows can remain; do not delete production data.

## Environment variables

Use the placeholders in [the root environment example](../.env.example). The backend environment section of [Docker Compose](../docker-compose.yml) passes these variables to the container.

| Variable | Default | Purpose |
| --- | --- | --- |
| `MAIL_FROM` | `no-reply@eventina.local` | Sender address authorized by the provider; use the same address as `SMTP_USERNAME` for Gmail |
| `SMTP_HOST` | `localhost` | SMTP hostname, `smtp.gmail.com` for Eventina Gmail |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_USERNAME` | empty | SMTP account username |
| `SMTP_PASSWORD` | empty | SMTP password or Google App Password |
| `SMTP_AUTH` | `true` | SMTP authentication |
| `SMTP_STARTTLS` | `true` | Enable and require STARTTLS |
| `SMTP_SSL` | `false` | Enable implicit TLS, typically on port 465 |
| `FRONTEND_BASE_URL` | `http://localhost:3000` | Public frontend origin, optionally including an application prefix |
| `TICKET_PAGE_PATH` | `/ticket` | Frontend ticket page prefix, without a trailing slash |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:3001` | Origins allowed to call the backend |

For Gmail, enable 2-Step Verification and create an App Password. Use port `587` with STARTTLS, or port `465` with `SMTP_SSL=true` and `SMTP_STARTTLS=false`. Network connection, read and write timeouts are each five seconds.

If `FRONTEND_BASE_URL=https://events.example.com` and `TICKET_PAGE_PATH=/ticket`, ticket links target `https://events.example.com/ticket/<encoded access token>`. Invitation links target `https://events.example.com/invitation/<encoded token>`.

## Message content

The invitation email contains the inviter, company, role, invitation link and expiry. The ticket email contains the participant name, event title, start date and time, location and a **View My Ticket** button. Both include a plain-text alternative. All dynamic HTML values are escaped and tokens are encoded as URL path segments.

## Testing

Run the backend tests from the backend directory with JDK 21 or newer:

```powershell
./mvnw.cmd test
```

Tests use an isolated H2 database and mock the sender interfaces or `JavaMailSender`; they need no SMTP credentials or PostgreSQL instance.

To verify real delivery, make sure the untracked `.env` contains the current Eventina Gmail address and App Password, then rebuild the backend image because templates and code are packaged inside the JAR:

```powershell
docker compose up -d --build backend
```

Send an invitation from the team page or approve a real participant registration, then check the recipient inbox. Do not use synthetic `@eventina.test` addresses for real Gmail delivery.

## Security

Failure logging must not contain recipient addresses, ticket links, invitation tokens or SMTP exception messages. Keep `spring.mail.properties.mail.debug=false` and Hibernate bind-parameter tracing disabled. The templates and MIME helper escape dynamic values; the access and invitation tokens are private credentials.
