# Eventina acceptance email setup

Acceptance emails use Spring Boot Mail and a persistent database outbox. Delivery is disabled by default. Configure SMTP and the participant-facing ticket URL, then enable the worker. Credentials belong in environment variables or an untracked local environment file; never put them in source control or chat.

## Ticket service integration

The backend ticket agent and email implementation share [TicketIssuedEvent](src/main/java/com/example/backend/ticket/TicketIssuedEvent.java):

```java
new TicketIssuedEvent(
    ticket.getId(),
    participant.getEmail(),
    participant.getFirstName() + " " + participant.getLastName(),
    event.getTitle(),
    event.getStartsAt(),
    event.getLocation(),
    ticket.getAccessToken()
);
```

The ticket service must publish this application event **inside the existing approval transaction, immediately after saving and flushing a newly created ticket**. The ticket agent owns that publisher and the approval logic. Combine the ticket and email changes for the complete approval-to-email flow. Existing tickets returned by repeated approvals must not publish another event. The ticket service serializes creation for each registration; the outbox also enforces one row per ticket ID.

[TicketIssuedEmailListener](src/main/java/com/example/backend/notification/TicketIssuedEmailListener.java) handles the event before commit and calls [AcceptanceEmailService.queueAcceptance](src/main/java/com/example/backend/notification/AcceptanceEmailService.java). Its mandatory transaction joins the ticket transaction. If approval, ticket saving, the outbox insert, or commit fails, no deliverable outbox row remains. Events published outside a transaction are ignored. A direct call to `queueAcceptance` without a transaction is rejected.

The worker reads only committed rows. SMTP runs in a separate transaction for each delivery, so an SMTP outage does not undo a committed approval. Requests persist across application restarts and are queued even while the delivery worker is disabled. Enabling delivery will send eligible queued requests, including older ones.

## SMTP environment variables

Use the placeholders in [the root environment example](../.env.example). The backend environment section of [Docker Compose](../docker-compose.yml) passes these variables to the container.

| Variable | Default | Purpose |
| --- | --- | --- |
| `ACCEPTANCE_EMAIL_ENABLED` | `false` | Enable SMTP delivery and SMTP health checks |
| `MAIL_FROM` | `no-reply@eventina.local` | Sender address authorized by your provider |
| `SMTP_HOST` | `localhost` | SMTP hostname |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_USERNAME` | empty | SMTP account username |
| `SMTP_PASSWORD` | empty | SMTP password or provider app password |
| `SMTP_AUTH` | `true` | SMTP authentication |
| `SMTP_STARTTLS` | `true` | Enable and require STARTTLS |
| `SMTP_SSL` | `false` | Enable implicit TLS, typically on port 465 |
| `FRONTEND_BASE_URL` | `http://localhost:3000` | Public frontend origin, optionally including an application prefix |
| `TICKET_PAGE_PATH` | `/ticket` | Frontend ticket page prefix, without a trailing slash |
| `ACCEPTANCE_EMAIL_MAX_ATTEMPTS` | `5` | Maximum attempts before automatic retries stop |
| `ACCEPTANCE_EMAIL_RETRY_DELAY` | `PT1M` | Initial retry delay, in ISO 8601 duration format |
| `ACCEPTANCE_EMAIL_POLL_INTERVAL` | `PT30S` | Delay between worker batches |
| `ACCEPTANCE_EMAIL_BATCH_SIZE` | `20` | Maximum deliveries per batch |

For port 465, set `SMTP_SSL=true` and `SMTP_STARTTLS=false`. For port 587, keep the STARTTLS defaults. Network connection, read, and write timeouts are each five seconds.

For example, `FRONTEND_BASE_URL=https://events.example.com` and `TICKET_PAGE_PATH=/ticket` produce `https://events.example.com/ticket/<encoded access token>`. This is a frontend route; the backend retrieval endpoint supplied by the ticket agent is `/api/tickets/{accessToken}` and requires authentication. The integrated participant page is `/ticket/[accessToken]` and uses the existing login flow. Use the isolated QA stack for local email testing; see [the integration report](docs/qr-ticket-integration-report.md).

The HTML email includes the participant name, event title, start date and time, location, and a **View My Ticket** button. It also includes a plain-text alternative. All dynamic HTML values are escaped and the token is encoded as a URL path segment. Event time is the existing event `LocalDateTime`, without inventing a timezone conversion.

## Failed deliveries and duplicate prevention

Delivery states are `PENDING`, `FAILED`, and `SENT`. A database row lock serializes workers attempting the same ticket. Once a delivery is marked `SENT`, repeated polling, duplicate events, and retry requests do not resend it. Keep sent rows to preserve this deduplication history.

Failed deliveries retry with exponential backoff: by default one, two, four, and eight minutes after successive failures, stopping after five total attempts. The delay is capped at one day. A failed delivery at its attempt limit remains in the database with no next attempt time. After correcting SMTP configuration, an authorized internal operations workflow can call:

```java
acceptanceEmailService.retryFailedDelivery(ticketId);
```

This returns `true` only for a failed delivery, resets its attempt budget, and makes it eligible for the next worker poll. There is no public retry HTTP endpoint. Inspect status using a query that excludes addresses, names, and tokens:

```sql
SELECT ticket_id, status, attempts, next_attempt_at, sent_at
FROM acceptance_email_deliveries
ORDER BY created_at DESC;
```

SMTP cannot provide an atomic commit with the application database. A process crash after SMTP accepts a message but before `SENT` commits can cause a retry to send a duplicate. The implementation prevents ordinary duplicate approvals and concurrent worker sends; delivery across that crash window is at least once. SMTP acceptance also does not confirm inbox delivery or detect later bounces.

Failure logs contain only the ticket database ID and attempt count. SMTP exception messages and message content are not logged. Keep SMTP debug and Hibernate bind-parameter tracing disabled. Treat the outbox access token and recipient data as private database content with the same access controls as the ticket table.

## Database setup

The current project uses Hibernate `ddl-auto=update`, which creates the outbox table. For environments with schema updates disabled, apply [002_create_acceptance_email_deliveries.sql](src/main/resources/db/manual/002_create_acceptance_email_deliveries.sql) once before deploying. This is a manual schema script, not an automatically applied migration; it follows the ticket branch's manual schema convention.

## Testing without credentials

Run the backend tests from this directory with JDK 21 or newer:

```powershell
./mvnw.cmd test
```

Tests use an in-memory H2 database and a mocked sender, with no SMTP credentials or PostgreSQL instance. They cover successful commit, rollback, isolation from uncommitted rows, required transactions, duplicate events, concurrent delivery, automatic and manual retries, failure isolation, safe URL configuration, HTML escaping, and actual MIME construction through a mocked `JavaMailSender`.

To inspect messages manually, start Mailpit locally:

```powershell
docker run --rm --name eventina-mailpit -p 127.0.0.1:1025:1025 -p 127.0.0.1:8025:8025 axllent/mailpit
```

Set `ACCEPTANCE_EMAIL_ENABLED=true`, `SMTP_HOST=localhost`, `SMTP_PORT=1025`, `SMTP_AUTH=false`, `SMTP_STARTTLS=false`, and `SMTP_SSL=false`. Leave the SMTP username and password empty. When the backend runs in Docker Desktop, use `SMTP_HOST=host.docker.internal` instead. The Mailpit inbox is at `http://localhost:8025`. Approve a pending registration with both backend branches integrated, verify that one acceptance email arrives, and approve it again to verify that no second email is sent.
