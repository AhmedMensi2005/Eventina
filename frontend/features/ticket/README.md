# Participant digital tickets

The `/ticket/[accessToken]` route uses Eventina's existing design and requires the participant's existing account. The browser reads the existing `access_token` JWT and requests `GET /api/tickets/{accessToken}`. A private link alone does not grant access. The owning participant, an organizer, or an administrator can retrieve a confirmed registration's ticket.

## Runtime configuration

Docker uses `NEXT_PUBLIC_API_URL=/api/backend` and `BACKEND_URL=http://backend:8080`. Next.js forwards `/api/backend/:path*` to the backend without dropping its `/api` prefix. Direct local development can use `NEXT_PUBLIC_API_URL=http://localhost:8080` instead. The backend CORS allowlist must include the frontend origin.

Acceptance email links use `FRONTEND_BASE_URL` and `TICKET_PAGE_PATH=/ticket`. Both backend CORS layers read `CORS_ALLOWED_ORIGINS`. Ticket mocks require explicit `NEXT_PUBLIC_TICKET_USE_MOCKS=true`, work only in development, and never run in production. They recognize `demo-approved`, `demo-invalid`, `demo-revoked`, and `demo-error`.

The Join Form retains its local demo mode. Set `NEXT_PUBLIC_JOIN_USE_MOCKS=false` to load real questions and create the authenticated participant's registration before submitting answers. Docker sets this mode automatically. Real registrations use the ID returned by Spring Boot.

## API contract

The adapter reads the backend's nested DTO:

```json
{
  "registrationStatus": "CONFIRMED",
  "participant": { "firstName": "Amira", "lastName": "Example" },
  "event": {
    "title": "Community gathering",
    "startsAt": "2027-01-15T09:30:00",
    "location": "Tunis"
  },
  "qrToken": "separate-backend-qr-credential"
}
```

The application preserves its existing database status `CONFIRMED`; the ticket UI calls this approved. Backend `LocalDateTime` values have no offset and appear as event-local wall time. The adapter passes only display fields and the QR payload to the view, excluding email addresses, IDs, and the access credential.

| Result | UI |
| --- | --- |
| Confirmed DTO with complete valid details | Acceptance message, ticket, QR and print button |
| Missing or expired JWT, or HTTP 401 | Sign-in prompt preserving the ticket destination |
| HTTP 400, 403 or 404; pending registration | Ticket not found, without details or QR; option to sign in with another account |
| HTTP 410 or cancelled DTO | Revoked ticket |
| Network failure, timeout, malformed data or other server error | Retry state |

Login accepts only a relative `/ticket/<URL-safe-token>` return destination and otherwise preserves the existing admin destination. It cannot redirect to an arbitrary external URL.

If an acceptance link shows **Ticket not found**, compare the email's recipient with the signed-in account. A different participant receives the same response as an invalid link to protect the ticket owner's privacy. Use **Sign in with another account** to sign in with the email recipient's account and return to the ticket. Login and signup requests omit any previous session token, so an expired session cannot reject otherwise valid credentials.

The QA runner creates separate `participant-`, `failure-` and `race-` accounts. Each acceptance email belongs to its own recipient; the most recent email may belong to a different test account.

## Privacy and printing

Retrieval sends `Authorization: Bearer <JWT>`, uses `cache: no-store`, rejects redirects and times out after ten seconds. Both API and page responses forbid caching. Page headers also prevent referrer forwarding and search indexing. Development request logging ignores ticket URLs. Errors never dump Axios request configurations or private ticket URLs.

Only approved results generate a QR code, locally in the browser. The QR encodes the backend `qrToken` exactly, independently of the access token. The inline PNG uses black modules, a white four-module quiet zone and error correction. No external QR service receives it. An opt-in disclosure shows that same admission token for manual entry and offers copying on an explicit click; clipboard failure leaves selectable text. It does not display the private ticket-page access token or add credential storage. Share the admission code only with event staff, just like the QR.

The print button opens the browser print dialog. Print styles hide controls and extra chrome and keep the QR visible. Organizer check-in uses the [shared API contract](../../../docs/api/CHECK_IN_API_CONTRACT.md); decoding the QR alone does not validate admission or prevent reuse of a printed ticket. Only backend confirmation records attendance and consumes admission.

## Verification

```sh
npm run test:ticket
npm run typecheck
npm run lint
npm run build
```

The integration report records executed checks and the existing repository lint failures. Use the isolated PostgreSQL and Mailpit stack and its synthetic accounts for end-to-end testing; see [the integration report](../../../backend/docs/qr-ticket-integration-report.md).
