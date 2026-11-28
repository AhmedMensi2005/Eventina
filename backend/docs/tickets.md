# Ticket approval and integration

Approving an existing registration changes its status to `CONFIRMED` and creates one ticket in the same transaction. The existing Join Form, answers, and registration creation flow remain the source of participant registrations.

## HTTP API

Both routes require the existing Bearer JWT. JWT subjects contain the user's email address.

| Request | Authorization | Result |
| --- | --- | --- |
| `POST /api/registrations/{id}/approve` | `ROLE_ORGANIZER` or `ROLE_ADMIN` | `200` with the ticket DTO; repeated approval returns the same ticket and tokens |
| `GET /api/tickets/{accessToken}` | Registration participant, `ROLE_ORGANIZER`, or `ROLE_ADMIN` | `200` with the same DTO if the registration is still confirmed |

Approval returns `404` for an unknown registration and `409` for a cancelled registration. Authentication failures return `401`; approval by other roles returns `403`. Ticket lookup returns `404` for an unknown token, an unconfirmed registration, or another participant's ticket. Responses containing tickets have `Cache-Control: no-store`.

Organizer and administrator access is role-wide: the existing Event model has no organizer ownership association. The ticket API adds no ownership field or event assignment system.

The JSON response has these fields:

```json
{
  "id": 10,
  "registrationId": 20,
  "registrationStatus": "CONFIRMED",
  "accessToken": "<43-character URL-safe token>",
  "ticketPath": "/api/tickets/<accessToken>",
  "qrToken": "<separate 43-character URL-safe token>",
  "issuedAt": "2026-11-28T12:00:00Z",
  "participant": {
    "id": 30,
    "firstName": "Sam",
    "lastName": "Example",
    "email": "sam@example.com"
  },
  "event": {
    "id": 40,
    "title": "Eventina meetup",
    "location": "Tunis",
    "startsAt": "2026-12-01T09:00:00",
    "endsAt": "2026-12-01T17:00:00"
  }
}
```

Event dates preserve the existing `LocalDateTime` convention and have no offset. `issuedAt` is a UTC instant. The frontend can encode `qrToken` as its QR payload. The QR token cannot retrieve a ticket through the access-token endpoint; no scanning or check-in endpoint is implemented here.

Email code owns a configurable frontend base URL and ticket path, defaulting to `/tickets/{token}`, where `{token}` is the access token. That default is an integration contract; the frontend page does not exist yet. The frontend must authenticate before fetching `ticketPath`; possession of a token alone does not bypass the JWT requirement.

## Acceptance email handoff

The service publishes [TicketIssuedEvent](../src/main/java/com/example/backend/ticket/TicketIssuedEvent.java) using `ApplicationEventPublisher` after `saveAndFlush`, only when creating a new ticket. The event is published inside the transaction and contains:

```java
TicketIssuedEvent(
    Long ticketId,
    String recipientEmail,
    String participantName,
    String eventTitle,
    LocalDateTime eventDate,
    String location,
    String accessToken
)
```

`participantName` joins the first and last names with a space; `eventDate` is the event start time. The record's `toString()` returns only `TicketIssuedEvent[ticketId=<id>]`. Consumers must not log event fields or tokens.

The agreed email integration uses `@TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)` to call `AcceptanceEmailService.queueAcceptance(...)`. That method requires `Propagation.MANDATORY` and inserts a durable outbox row with `ticket_id` as its primary key in the existing transaction. A listener exception rolls back both approval and ticket issuance. The worker processes only committed rows, using a pessimistic row lock and `Propagation.REQUIRES_NEW` for each row, and retries delivery failures. Do not send email inside the listener. Repeated approval and a failed ticket save publish no new event. This branch includes the event contract and publisher only; the email branch implements the listener, outbox, and worker.

## Persistence and lifecycle

The table has a non-null foreign key to the registration and unique constraints on registration ID, access token, and QR token. Issuance acquires a pessimistic write lock on the registration to serialize concurrent approvals. Each token contains 32 bytes from `SecureRandom`, encoded as unpadded Base64 URL text. Database constraints reject collisions and roll back issuance rather than permitting duplicate credentials.

Only `CONFIRMED` registrations can receive or retrieve tickets. Retrieval reads the current registration status on every request, so changing it to `PENDING` or `CANCELLED` invalidates retrieval without deleting the ticket. This change introduces no status-reset or cancellation endpoint. Approval of an existing confirmed registration without a ticket creates its missing ticket; no automatic backfill runs.

The application currently uses `spring.jpa.hibernate.ddl-auto=update` and has no migration runner. Hibernate creates the ticket table in that configuration. For an existing PostgreSQL deployment where Hibernate updates are disabled, apply [001_create_tickets.sql](../src/main/resources/db/manual/001_create_tickets.sql) once before deploying. Do not apply it after Hibernate has already created the table. It requires the existing `event_registrations` table and does not change registration data.

## Backend verification

Run `./mvnw test` from the backend directory, or `mvnw.cmd test` on Windows, with a JDK supporting Java 21. Tests use an isolated H2 database in PostgreSQL mode and a test-only JWT secret, without production database credentials. H2 verifies persistence and locking behavior; it does not replace deployment validation against PostgreSQL.
