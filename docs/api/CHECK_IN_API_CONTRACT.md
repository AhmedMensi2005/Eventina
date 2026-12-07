# Eventina check-in API contract

Status: implemented on `feature/check-in-api`. This is the shared frontend/backend integration contract. No frontend files were changed. Existing ticket issuance and email delivery remain unchanged.

## Authentication and authorization

Every endpoint requires the existing `Authorization: Bearer <JWT>` header. The JWT subject is the operator's email address. Resolve that subject case-insensitively against the existing user repository; never accept an operator ID, email, role, or company from the request body. Require an active persisted user and the appropriate JWT role:

- `ROLE_ORGANIZER`: the persisted organizer must be assigned in the requested event's existing `organizers` relationship.
- `ROLE_ADMIN`: the persisted administrator must belong to the event's company.
- Other accounts, unrelated organizers, administrators from another company, and unresolvable/inactive accounts: `403 FORBIDDEN`.

Email is an identity lookup, not proof of event authorization. Possession of a ticket, knowing a participant email, or sharing the participant's company does not grant access. This API does not add an email-verification prerequisite or staff assignment system. Managers without one of the supported roles are not authorized.

Authorize the requested event before looking up a ticket or disclosing participant information. A missing event returns `404 EVENT_NOT_FOUND`; a present but unauthorized event returns `403 FORBIDDEN`. Missing/invalid/expired JWTs return `401` through existing Spring Security handling; clients must not require a JSON error body for those responses.

All check-in responses, including application errors, use `Cache-Control: no-store`. Never log or place ticket credentials in URLs, analytics, or browser storage.

## Exact admission credential format

The existing `TicketResponse.qrToken` is the sole admission credential. Its exact format is 43 case-sensitive ASCII characters matching `^[A-Za-z0-9_-]{43}$`: 32 random bytes encoded as unpadded Base64 URL text.

- QR payload: **the raw `qrToken` string exactly**, without URL, JSON, event ID, prefix, or whitespace.
- Manual code: **the identical raw `qrToken` string**, with the same length and case. No short code, ticket ID, registration ID, email, or second credential is introduced.
- The separate `accessToken` in emailed ticket-page links is NOT an admission credential and must be rejected by these endpoints.
- Existing email links continue to open the authenticated ticket page, which renders `qrToken` as a QR code. Existing UI does not display a manual code; exposing/copying that same admission credential is a separate frontend integration task.
- Input is not case-folded or silently rewritten. Clients may trim accidental surrounding whitespace before submission; the API requires the exact format.

Illustrative, non-production admission token used below: `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq` (43 characters).

## Endpoints

| Method | Path | Success |
| --- | --- | --- |
| POST | `/api/events/{eventId}/check-ins/verify` | `200`, ticket verification; never consumes a ticket |
| POST | `/api/events/{eventId}/check-ins` | `201`, newly recorded attendance |
| GET | `/api/events/{eventId}/check-ins` | `200`, paginated attendance history |
| GET | `/api/events/{eventId}/check-ins/stats` | `200`, event-wide counts |

`eventId` is a positive integer. POST bodies require `Content-Type: application/json`. IDs below are JSON numbers.

## Verify and confirm requests

Both POST endpoints accept the same DTO:

```json
{
  "ticketCode": "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
  "method": "QR_SCAN"
}
```

Both fields are required. `method` is exactly `QR_SCAN` or `MANUAL_CODE`; for manual entry, send the same credential with `"method": "MANUAL_CODE"`. Verification records nothing; its method is not trusted or retained for later confirmation. Confirmation must include both fields again. Do not send participant information, verification results, a timestamp, or an operator ID.

## Shared ticket result DTO

Successful verification of an unused eligible ticket returns:

```json
{
  "eventId": 8,
  "ticketId": 10,
  "registrationId": 20,
  "registrationStatus": "CONFIRMED",
  "registeredAt": "2026-12-01T10:30:00",
  "ticketStatus": "VALID",
  "participant": {
    "id": 30,
    "firstName": "Sam",
    "lastName": "Example",
    "fullName": "Sam Example",
    "email": "sam@example.com"
  },
  "checkIn": null
}
```

Participant fields are limited to existing registration-list information plus the participant ID and derived full name. No password, credentials, or unrelated profile fields are returned. `registeredAt` follows the existing registration `LocalDateTime` convention (no UTC suffix); check-in timestamps below are UTC instants.

Successful confirmation returns `201` with that same DTO, `ticketStatus: "CHECKED_IN"`, and a non-null `checkIn`:

```json
{
  "id": 41,
  "checkedInAt": "2026-12-05T19:25:30.123456Z",
  "method": "QR_SCAN",
  "performedBy": {
    "id": 12,
    "fullName": "Alex Organizer"
  }
}
```

The block above is the exact nested `checkIn` object, not a different top-level response. For manual confirmation, its `method` is `MANUAL_CODE`. `performedBy` identifies the operator actually resolved from the authenticated JWT, not the participant.

Repeated verification of a previously consumed ticket returns `200` with `ticketStatus: "CHECKED_IN"` and the original `checkIn`. It does not create attendance, update its timestamp/operator/method, or make the ticket valid again. The frontend must disable confirmation for this state. Confirmation itself independently rejects duplicates even if the frontend ignores this rule.

## Eligibility and concurrency

Both POSTs independently check authorization, ticket existence, event ownership, current registration eligibility, event cancellation, and prior consumption. A valid unused ticket requires `registrationStatus: CONFIRMED` and a non-cancelled event. No new event date/window restriction is introduced.

Existing registration statuses are `PENDING`, `CONFIRMED`, and `CANCELLED`. There is no separate ticket revocation field or revocation endpoint today. Cancellation of the registration or event is treated as `TICKET_REVOKED`; a pending registration is `REGISTRATION_NOT_APPROVED`. Do not invent a separate ticket status mutation workflow.

For a matching already-used ticket, verification returns the original attendance even if the registration/event was subsequently cancelled; confirmation returns `ALREADY_CHECKED_IN`. Its current registration status remains visible to the authorized operator. For unused tickets, cancellation/approval checks determine eligibility.

Confirmation revalidates in one transaction, serializing on the existing registration row (also locked by approval). Attendance has a database unique constraint on ticket ID. Two simultaneous confirmations yield exactly one `201`; the other returns `409 ALREADY_CHECKED_IN`. Tickets and attendance history are never deleted or reset by these endpoints. A verification result is a snapshot, not a reservation or authorization token; eligibility can change before confirmation.

## Attendance list

`GET /api/events/8/check-ins?page=0&size=20&search=Sam`

- `page`: zero-based, default `0`, minimum `0`.
- `size`: default `20`, range `1..100`.
- `search`: optional, trimmed, maximum 100 characters; case-insensitive literal substring match across participant first name, last name, full name, and email. Empty means no filter. `%` and `_` are literal characters, not wildcard operators.
- Fixed ordering: `checkedInAt DESC`, then attendance ID descending for deterministic ties. No client-provided sort field is accepted.
- Includes historical attendance even if the registration/event is later cancelled. Each item is the shared ticket result DTO, always with `ticketStatus: CHECKED_IN` and its original `checkIn`.

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0
}
```

The response is an explicit DTO, not Spring's internal `Page` serialization. `totalElements` is the number of matching attendance rows, not all registrations. An out-of-range page returns empty `content` with the actual totals.

## Attendance statistics

`GET /api/events/8/check-ins/stats`

```json
{
  "eventId": 8,
  "totalEligibleParticipants": 100,
  "totalCheckedInParticipants": 41,
  "eligibleCheckedInParticipants": 40,
  "remainingEligibleParticipants": 60,
  "attendancePercentage": 40.0
}
```

- `totalEligibleParticipants`: currently confirmed registrations with an existing ticket for this event, including consumed tickets. Zero for a cancelled event. Pending/cancelled registrations and confirmed registrations without a ticket are excluded.
- `totalCheckedInParticipants`: all historical attendance for the event, including subsequently cancelled registrations.
- `eligibleCheckedInParticipants`: attendance whose registration/ticket is in the current eligible population above.
- `remainingEligibleParticipants = totalEligibleParticipants - eligibleCheckedInParticipants`.
- `attendancePercentage = 100 * eligibleCheckedInParticipants / totalEligibleParticipants`, rounded to two decimal places; `0.0` for zero eligible participants.

The separate historical and eligible attendance counts prevent negative remaining counts or percentages above 100 after cancellations. Counts are event-wide and not affected by list search/pagination; calculate them from a consistent database snapshot.

## Application errors

Application errors retain the existing `message` field and add machine-readable `code` and nullable `checkIn`. They never contain participant details, raw tokens, SQL text, or stack traces.

```json
{
  "code": "INVALID_TICKET",
  "message": "Ticket not found",
  "checkIn": null
}
```

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Missing/invalid fields, invalid method, malformed JSON, invalid event ID, or invalid pagination/search |
| 403 | `FORBIDDEN` | Authenticated caller cannot manage the requested event |
| 404 | `EVENT_NOT_FOUND` | Requested event does not exist |
| 404 | `INVALID_TICKET` | Well-formed admission credential does not identify a ticket (including a ticket-page access token) |
| 409 | `WRONG_EVENT` | Ticket belongs to a different event; no details of that event/participant are exposed |
| 409 | `REGISTRATION_NOT_APPROVED` | Unused ticket's registration is not confirmed |
| 409 | `TICKET_REVOKED` | Unused ticket's registration or event is cancelled |
| 409 | `ALREADY_CHECKED_IN` | Confirmation attempted on a consumed ticket |

For duplicate confirmation only, `checkIn` contains the original nested attendance DTO described above:

```json
{
  "code": "ALREADY_CHECKED_IN",
  "message": "Ticket has already been checked in",
  "checkIn": {
    "id": 41,
    "checkedInAt": "2026-12-05T19:25:30.123456Z",
    "method": "QR_SCAN",
    "performedBy": { "id": 12, "fullName": "Alex Organizer" }
  }
}
```

Forbidden example:

```json
{
  "code": "FORBIDDEN",
  "message": "You cannot manage this event",
  "checkIn": null
}
```

Use `code`, not English message text, for frontend behavior. Authentication failures generated by Spring Security may have no JSON body. Unexpected server/network failures must be handled without assuming check-in failed: reverify to discover whether attendance committed before retrying. No automatic retry should hide a duplicate response.
