# Participant digital tickets

The public App Router route `/ticket/[accessToken]` sits outside the authenticated
admin layout. It uses the existing Eventina colors, spacing, radii, and local fonts.
The Join Form and backend are unchanged.

## Development previews

Run `npm ci` and `npm run dev` from the frontend directory, then open:

- `/ticket/demo-approved`: approved sample, participant details, and scannable QR.
- `/ticket/demo-invalid`: invalid/unapproved ticket.
- `/ticket/demo-revoked`: revoked ticket, with no participant details or QR.
- `/ticket/demo-error`: API error with a retry button.

Mocks default on **only in development**, when `TICKET_API_URL` is unset and
`TICKET_USE_MOCKS` is not `false`. Unknown mock tokens are invalid. The approved
sample is visibly marked as not valid for entry, including when printed.
Loading appears while the server resolves the route and fetches the ticket;
network throttling against a delayed API response makes it easy to inspect.

## Spring Boot adapter contract (pending backend agreement)

No ticket endpoint or agreed DTO exists in this repository yet. The isolated
[adapter](../../services/ticket.service.ts) assumes the following contract. Confirm
the path, status mapping, and DTO with the backend before enabling real tickets.

Configure these **server-side runtime variables** in `frontend/.env.local` or the
deployment environment (restart the dev server after changing them):

```dotenv
TICKET_API_URL=http://localhost:8080/tickets
TICKET_USE_MOCKS=false
```

`TICKET_API_URL` is the complete ticket collection URL, including `/api` if required.
For Docker, use the backend service hostname rather than `localhost`. Requests use
`GET {TICKET_API_URL}/{encodedAccessToken}`, `Accept: application/json`, a ten-second
timeout, and no session JWT. The access token itself authorizes this public link.
Requests do not follow redirects. The default collection URL is
`http://localhost:8080/tickets`; production always calls the API and never uses mocks.

Expected approved response:

```json
{
  "status": "APPROVED",
  "participantName": "Amira Ben Salem",
  "eventTitle": "Eventina Creative Gathering",
  "startsAt": "2027-06-19T09:30:00+01:00",
  "timeZone": "Africa/Tunis",
  "location": "Dar El Jeld, Tunis, Tunisia",
  "qrToken": "opaque-backend-check-in-token"
}
```

`startsAt` must include a time-zone offset or `Z`. Optional `timeZone` is an IANA
event zone; if absent, the UI explicitly displays UTC. The QR encodes `qrToken`
exactly, independently of the URL access token. It is generated locally using
`qrcode`, with a four-module white quiet zone, black modules, and error correction.
The token must be nonblank and at most 1,500 UTF-8 bytes.

| Response                                                                 | UI                                       |
| ------------------------------------------------------------------------ | ---------------------------------------- |
| 200, `status: APPROVED`, complete valid fields                           | Accepted ticket with QR and print action |
| 200, `status: REVOKED`, or HTTP 410                                      | Revoked ticket                           |
| HTTP 400/401/404, or 200 with `PENDING`/`REJECTED`/`INVALID`             | Invalid/unapproved ticket                |
| Other HTTP failures, timeout/network failure, malformed/unsupported data | API error with retry                     |

A 403 is treated as an API error until the backend explicitly agrees that it means
revocation. Status-only responses need no participant data. Only approved tickets
can display a QR. Revocation is authoritative at check-in: the scanner must validate
the QR token with the backend, including for previously printed tickets.

## Privacy and printing

Ticket retrieval is server-only and uses `fetch(..., { cache: "no-store" })`.
`connection()` inside Suspense ensures request-time rendering with the existing
Cache Components configuration. Scoped ticket response headers prohibit caching,
referrer forwarding, and search indexing; ticket metadata also disables indexing.
No tokens are stored in browser storage or logged by the feature. The QR is an
inline PNG with image optimization disabled, so no third-party QR service or image
cache receives the payload. The UI does not display either raw token.

Print opens the browser print dialog. Print styles keep the ticket and QR together,
use a white background for scanning, and hide buttons and extra page chrome. The
development sample notice remains visible. On phones the ticket stacks vertically.

## Checks

```sh
npm run test:ticket
npm run typecheck
npm run lint
npm run build
```

The ticket tests cover the API contract, encoded URL, no-store fetch, status
mapping, malformed data, network/timeout failures, and production mock isolation.
Manually check mobile layout, QR decoding, loading, retry, and print preview.
