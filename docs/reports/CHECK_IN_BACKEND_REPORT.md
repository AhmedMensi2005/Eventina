# Eventina check-in backend report

## Delivery

Implemented on `feature/check-in-api`, based on `796140e`. The exact delivered commit SHA is supplied in the final handoff (a commit cannot embed its own final hash). No merge, frontend modification, dependency change, production database change, or volume deletion was performed.

The shared [API contract](../api/CHECK_IN_API_CONTRACT.md) specifies all four endpoints, exact JSON fields, pagination/search, authentication, authorization, admission credential format, status codes, and failed/successful examples.

## Inspection findings and design decisions

- Existing registrations are `EventRegistration`, with `PENDING`, `CONFIRMED`, and `CANCELLED` statuses. Approval locks the registration and issues one ticket transactionally.
- Existing tickets contain distinct random `accessToken` and `qrToken` credentials, with one ticket per registration. Frontend QR generation encodes the raw `qrToken`, not the emailed ticket-page credential.
- Acceptance email uses the existing transaction-bound issuance event and durable delivery outbox. Those flows and token generation were not changed.
- The current event entity already has an organizer-assignment relationship and a company. The new API requires the assigned persisted organizer with `ROLE_ORGANIZER`, or a same-company persisted administrator with `ROLE_ADMIN`. JWT subject email is resolved case-insensitively; inactive/unknown accounts cannot operate check-in. Role claims alone are insufficient.
- Legacy registration/ticket endpoints use broader role authorization. They were not expanded or changed here; the ownership statement in the older ticket documentation does not describe the current event entity or this new API.
- Existing global application errors contain `message`. Scoped check-in advice retains that field and adds `code` and nullable `checkIn`, without altering other APIs. Existing Spring Security still owns unauthenticated responses.

### Why a dedicated attendance entity?

A successful admission is a historical action with an operator, timestamp, and method. Keeping it in its own immutable entity avoids overloading registration approval status or modifying existing ticket credentials. Its required ticket relationship determines its registration and event through existing foreign keys; redundant event/registration columns cannot drift out of sync. The API explicitly returns all three IDs.

Ticket consumption is derived from the existence of attendance, not an independently editable boolean. Database uniqueness on `ticket_id` enforces one attendance row per ticket. Neither verification nor repeated approval resets attendance. No ticket is deleted.

### Atomic confirmation and concurrency

Confirmation obtains the ticket's registration ID using the unique QR credential, locks that registration with the same pessimistic write-lock repository method used by approval, then loads/revalidates its current state and saves attendance in the transaction. Reading only the ID before locking avoids caching stale registration eligibility while waiting for another transaction.

A pessimistic lock means another transaction must wait until the current transaction commits or rolls back. Once released, the second scanner sees the committed attendance and receives `409 ALREADY_CHECKED_IN` with the original attendance. The unique database constraint also rejects duplicate attendance written outside the service. A rolled-back confirmation leaves the ticket unused. Verification never writes or reserves a ticket.

Eligibility requires a confirmed registration and a non-cancelled event. Cancelled registrations/events invalidate unused tickets with `TICKET_REVOKED`; there is no independent revocation system in the existing model. Historical attendance remains visible after cancellation and cannot be consumed again. There are no new event-time-window restrictions.

### Statistics and participant information

Responses include existing organizer-visible registration fields: first/last/full name, email, registration status/date, participant ID, and ticket/attendance state. Credentials and unrelated profile information are excluded.

The list provides bounded, zero-based pagination, literal case-insensitive participant name/email search, and deterministic descending timestamp/ID ordering. The stats repository uses one aggregate statement for a consistent snapshot. Historical attendance and currently eligible attendance are separate counts so later cancellations cannot create negative remaining counts or percentages above 100. See the contract for exact formulas.

## Changed files

Paths below are relative to this report.

| File | Purpose |
| --- | --- |
| [CheckIn.java](../../backend/src/main/java/com/example/backend/checkin/CheckIn.java) | Attendance entity; immutable ticket/operator/time/method; unique ticket constraint |
| [CheckInMethod.java](../../backend/src/main/java/com/example/backend/checkin/CheckInMethod.java) | Existing-token entry methods `QR_SCAN` and `MANUAL_CODE` |
| [CheckInRepository.java](../../backend/src/main/java/com/example/backend/checkin/CheckInRepository.java) | Attendance lookup, paginated specification support, snapshot statistics |
| [CheckInService.java](../../backend/src/main/java/com/example/backend/checkin/CheckInService.java) | Event authorization, eligibility, read-only verification, atomic confirmation, search/stats |
| [CheckInController.java](../../backend/src/main/java/com/example/backend/checkin/CheckInController.java) | Four REST endpoints and no-store success responses |
| [CheckInRequest.java](../../backend/src/main/java/com/example/backend/checkin/CheckInRequest.java) | Validated POST request; redacted diagnostic representation |
| [CheckInResponse.java](../../backend/src/main/java/com/example/backend/checkin/CheckInResponse.java) | Safe ticket, participant, operator and attendance DTOs |
| [CheckInPage.java](../../backend/src/main/java/com/example/backend/checkin/CheckInPage.java) | Stable pagination JSON independent of Spring internals |
| [CheckInStats.java](../../backend/src/main/java/com/example/backend/checkin/CheckInStats.java) | Explicit historical/eligible counts and percentage |
| [CheckInException.java](../../backend/src/main/java/com/example/backend/checkin/CheckInException.java) | Typed application failures and original attendance on duplicate confirmation |
| [CheckInExceptionHandler.java](../../backend/src/main/java/com/example/backend/checkin/CheckInExceptionHandler.java) | Scoped machine-readable, sanitized, no-store errors |
| [TicketRepository.java](../../backend/src/main/java/com/example/backend/ticket/TicketRepository.java) | Admission-token lookup returning only registration ID before locking |
| [003_create_check_ins.sql](../../backend/src/main/resources/db/manual/003_create_check_ins.sql) | Additive PostgreSQL migration with foreign keys, unique ticket and method constraints |
| [CheckInIntegrationTests.java](../../backend/src/test/java/com/example/backend/checkin/CheckInIntegrationTests.java) | 22 HTTP/service/database integration scenarios, including concurrent confirmation |
| [CheckInMigrationTests.java](../../backend/src/test/java/com/example/backend/checkin/CheckInMigrationTests.java) | Additive SQL migration, preservation, uniqueness and foreign-key checks |
| [CheckInRestartTests.java](../../backend/src/test/java/com/example/backend/checkin/CheckInRestartTests.java) | Full application close/start, persisted attendance reload and duplicate rejection |
| [CHECK_IN_API_CONTRACT.md](../api/CHECK_IN_API_CONTRACT.md) | Frontend integration source of truth, established before implementation |
| [CHECK_IN_BACKEND_REPORT.md](./CHECK_IN_BACKEND_REPORT.md) | Design, file inventory, validation, deployment and integration handoff |

## Validation performed

Java 21.0.13.1 and the existing Maven wrapper were used; no dependencies were added or changed.

| Check | Result |
| --- | --- |
| Backend compile, `mvnw.cmd -q -DskipTests compile` | Passed |
| Backend executable packaging, `mvnw.cmd -q -DskipTests package` | Passed |
| Full backend suite, `mvnw.cmd -q test` | **101 tests, 0 failures, 0 errors, 0 skipped** |
| Check-in suite on isolated H2 PostgreSQL mode | **24 tests passed** (22 integration, migration, restart) |
| Same check-in suite on isolated PostgreSQL **17.12** | **24 tests, 0 failures, 0 errors, 0 skipped** |
| PostgreSQL simultaneous QR/manual confirmations | Exactly one winner and one `ALREADY_CHECKED_IN`; one attendance row |
| PostgreSQL SQL migration | Existing ticket preserved; duplicate attendance and invalid foreign key rejected |
| PostgreSQL application restart | Original timestamp/operator/method/IDs retained; duplicate confirmation rejected after restart |
| Existing approval, ticket generation and email regressions | All existing suites passed, including 21 approval-journey tests, 24 ticket integration tests and 11 email integration tests |
| Patch whitespace review, `git diff --check` | Passed |

Coverage includes valid/repeated non-consuming verification, both entry methods, HTTP success/error DTOs, wrong event, pending/cancelled registration, cancelled event, invalid token and access-token rejection, rollback, database-level uniqueness, simultaneous entry, missing/invalid event, unrelated organizer, same-company vs unrelated administrator, forged role/account type, unknown/inactive actor, missing JWT, confirmation after changed eligibility/assignment, pagination/literal search, empty counts, confirmed registration without ticket, and statistics/history after cancellation.

Early test development exposed a helper-name compilation collision and two MockMvc harness problems (encoded search fixture and cleared SecurityContext). These were corrected; no final checks remain failing. Existing framework/Mockito warnings and expected email/ticket-failure-path log messages were observed but did not fail tests. Email regression verification uses automated test doubles; no real participant mail or live browser end-to-end check-in was performed. Frontend builds were intentionally not run because no frontend files changed.

### Test database isolation and reproduction

The default suite uses test-resource H2 databases only. The new integration suite has its own database name; the restart test uses a temporary file-backed H2 database and starts/closes the application twice. It does not point at application database configuration.

PostgreSQL validation used a dedicated local test container, `eventina-checkin-tests-20261205`, with three new databases: `checkin_tests` for integration, `checkin_migration` for manual DDL validation, and `checkin_restart` for persistence. No existing application database/container was changed. The test container is stopped after validation and retained; no Docker volume is deleted.

To repeat PostgreSQL validation, provision **fresh disposable databases**, then run from the backend directory, substituting their local port:

```powershell
.\mvnw.cmd -q '-Dtest=CheckIn*Tests' `
  '-Deventina.checkin.test-url=jdbc:postgresql://127.0.0.1:PORT/checkin_tests' `
  '-Deventina.checkin.test-driver=org.postgresql.Driver' `
  '-Deventina.checkin.test-user=postgres' `
  '-Deventina.checkin.migration-url=jdbc:postgresql://127.0.0.1:PORT/checkin_migration' `
  '-Deventina.checkin.restart-url=jdbc:postgresql://127.0.0.1:PORT/checkin_restart' test
```

These fixtures use a locally isolated test server with no password; they are not production connection settings. Integration uses `create-drop`; migration creates its own tables; restart uses `update` then `validate` without deleting its history. Never substitute an existing application database. Use new databases when repeating migration/restart tests because those deliberately preserve their schema/data.

## Deployment and frontend integration requirements

1. Use the existing JWT Bearer authentication. Assign the persisted organizer to the event, or use a persisted administrator of the event's company. An organizer role without event assignment must receive `403`.
2. The application currently uses Hibernate `ddl-auto=update`, which adds the attendance table on startup. If schema updates are disabled, apply [003_create_check_ins.sql](../../backend/src/main/resources/db/manual/003_create_check_ins.sql) once before deployment, after the existing ticket schema exists. Do not apply it after Hibernate already created the table. No automatic migration runner was added.
3. Send the exact existing raw `qrToken` in `ticketCode`. Manual entry uses the **same 43-character, case-sensitive token**, not the emailed link's `accessToken`. No second credential exists. The present ticket page does not display a manual code; a frontend manual-code affordance must expose/copy the same admission credential if desired.
4. Verification is optional and non-consuming. Confirmation always resends `ticketCode` plus the actual method. A `200` verification with `CHECKED_IN` shows original attendance and must not enable entry. A `201` confirmation records attendance; `409 ALREADY_CHECKED_IN` never records a second entry.
5. Bind to the exact DTOs/error codes and explicit page wrapper in the [contract](../api/CHECK_IN_API_CONTRACT.md). Never key behavior on English error text. Handle bare `401` responses from Spring Security. For an uncertain network outcome, reverify before retrying.
6. Preserve credentials/participant privacy: no URL query credentials, logging, browser storage, or external QR service. Refresh list/stats after confirmation. Use `eligibleCheckedInParticipants` and the documented denominator for percentage, not all historical attendance after cancellations.

All implementation is backend/documentation only. Existing approval, emailed ticket URLs, local QR generation and historical tickets remain compatible. No new user/staff assignment, registration, ticket issuance, revocation-management, or authentication subsystem was introduced.
