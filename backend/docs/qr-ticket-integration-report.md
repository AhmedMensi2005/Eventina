# QR ticket integration and QA report

> **Historical note:** the Mailpit-based QA harness and its Compose files were removed when Eventina moved all mail to the shared Gmail SMTP account. Commands and inbox references below describe the original validation run. Current setup: [ACCEPTANCE_EMAIL.md](../ACCEPTANCE_EMAIL.md).

The backend ticket, acceptance email and participant page implementations are integrated on `feature/qr-ticket`. The participant journey works against an isolated PostgreSQL and Mailpit deployment. Backend tests, ticket frontend tests, TypeScript, production builds and lint for changed frontend files pass. Full repository lint still fails on six errors and two warnings in unchanged source files, so the repository is not fully green.

Validation date: 28 November 2026. No remote push or merge into a protected branch was performed.

## Branches and backup

The original checkout was `feature/ticket-management` at `2ed7b34`. Its only untracked file was the user's root development instructions, which were preserved and excluded from integration commits. All three agent worktrees were clean and their implementations committed before integration began.

The agents used different branch names from the requested handoff. The requested local source names were created at their exact committed revisions:

| Merge order | Requested branch | Agent branch and source commit | Integration merge commit |
| --- | --- | --- | --- |
| 1 | `feature/ticket-backend` | `agents/ticket-generation-on-registration-approval`, `3ac245b` | `8b0e812` |
| 2 | `feature/ticket-email` | `agents/email-notification-service-implementation`, `f38ed58` | `14046fb` |
| 3 | `feature/ticket-frontend` | `agents/eventina-ticket-page-implementation`, `e0b3e4b` | `5924d90` |

Backup branch: `backup/qr-ticket-before-integration-20261128-2215`, at the original checkout revision. The original task branch, `main`, `develop` and `schedule-management` were not advanced.

## Merge conflicts and resolutions

The backend and frontend merges were clean. The email branch was based on an older project revision and produced three conflicts:

- [TicketIssuedEvent.java](../src/main/java/com/example/backend/ticket/TicketIssuedEvent.java): both branches defined the same seven fields. Kept the shared contract and the redacted `toString()`; the differences were formatting and comments.
- [Main application properties](../src/main/resources/application.properties): retained the current JWT settings and appended the email configuration. Taking the older email version alone would have lost authentication configuration.
- [Test application properties](../src/test/resources/application.properties): combined the ticket test signing key, H2 PostgreSQL mode and lock timeout with the email worker settings and disabled local environment import.

The automatic merge also duplicated H2 in [pom.xml](../pom.xml). Removed the duplicate while retaining the mail starter and existing OAuth2 and Lombok dependencies.

## Integration fixes and decisions

Email links now default to `/ticket/<accessToken>`, matching the actual frontend route. Backend retrieval remains `/api/tickets/<accessToken>`.

The frontend previously assumed an anonymous request, a flat DTO, `APPROVED`, and an offset-bearing timestamp. It now sends the existing login JWT, maps the backend's nested participant/event DTO, recognizes persisted `CONFIRMED`, and formats offset-free event dates as event-local wall time. A dedicated date formatter prevents a viewer's daylight-saving transition from shifting an event's displayed time. The existing registration enum is preserved: approved means `CONFIRMED`, and rejected or revoked means `CANCELLED`.

Ticket data loads in the browser because the existing authentication system stores its JWT in local storage. Signed-out or expired sessions show a sign-in prompt. Login returns only to a validated relative ticket path; other destinations retain the original admin behavior.

The existing Join Form used mock submissions and a constant registration ID. Real mode now loads backend questions, resolves the current participant, creates a registration, and submits answers using the returned ID. Local demo mode remains available; Docker explicitly enables real mode.

The Docker frontend uses a same-origin proxy and the backend service hostname. Both backend CORS layers now use the same configurable origin allowlist. This fixes browser POST requests that previously reached Spring but were rejected by CORS. Untrusted origins remain denied.

The lint toolchain paired Next 16 with `eslint-config-next` 15 and could not start. Aligned that development dependency to 16.4.5 under the task's authorization to fix incompatible dependencies. The lockfile was updated. No additional application dependency was introduced during integration.

## Security review

- Ticket access and QR credentials use independent 32-byte `SecureRandom` values. Database unique constraints and a registration row lock protect first issuance, repeated approvals and concurrent requests.
- Approval remains limited to organizer and administrator roles. Ticket retrieval requires its owning participant or authorized staff. Other participants receive the same 404 as an unknown ticket.
- Real Join Form integration exposed missing ownership checks. Participants can now create registrations and submit answers only for their own account. Staff retain their management access. Event-specific answers must reference the registration's event.
- Ticket, approval and outbox insertion share one transaction. Failed persistence, listener validation or rollback leaves no deliverable email request. SMTP delivery runs after commit and failure does not undo approval.
- Hibernate constraint diagnostics can contain private token values. Production suppresses those raw diagnostics, and ticket issuance logs only a sanitized registration ID before returning a generic conflict. SMTP failures also omit exception bodies, recipients and credentials.
- Ticket page and API responses use `no-store`; page responses also set `no-referrer` and `noindex`. Development request logs ignore ticket paths and login URLs that can contain a ticket return destination. Browser error handling does not dump authenticated Axios request objects.
- Frontend Docker builds exclude local environment files. SMTP credentials remain environment configuration. QA uses only synthetic `.test` recipients and an internal Mailpit server with no relay.

## Files changed during integration

This inventory covers integration edits and additions beyond the imported feature commits. The three source commits retain their original models, repositories, migrations, templates, styles and tests.

| Files | Change |
| --- | --- |
| [pom.xml](../pom.xml), [TicketIssuedEvent.java](../src/main/java/com/example/backend/ticket/TicketIssuedEvent.java) | Resolved shared dependency and event conflicts |
| [RegistrationService.java](../src/main/java/com/example/backend/registration/RegistrationService.java) | Added participant ownership checks and a clear duplicate-registration 409 |
| [AnswerService.java](../src/main/java/com/example/backend/answer/AnswerService.java) | Enforced ownership, request validity and event-question consistency |
| [SecurityConfig.java](../src/main/java/com/example/backend/auth/config/SecurityConfig.java), [CorsConfig.java](../src/main/java/com/example/backend/config/CorsConfig.java) | Shared configurable frontend origin allowlist |
| [TicketService.java](../src/main/java/com/example/backend/ticket/TicketService.java) | Sanitized ticket persistence errors and logs |
| [Main properties](../src/main/resources/application.properties), [test properties](../src/test/resources/application.properties) | Combined JWT/email configuration, fixed frontend path, protected diagnostics and test isolation |
| [TicketServiceTests.java](../src/test/java/com/example/backend/ticket/TicketServiceTests.java) | Verified sanitized save failures and no publication after failed persistence |
| [TicketApprovalJourneyTests.java](../src/test/java/com/example/backend/notification/TicketApprovalJourneyTests.java) | Added 12 combined workflow, transaction, SMTP, concurrency, ownership, registration and CORS tests |
| [Environment example](../../.env.example), [main Compose configuration](../../docker-compose.yml) | Aligned mail URLs, origins, backend proxy and real Join Form mode |
| [QA Compose configuration](../../docker-compose.qa.yml) | Added separate PostgreSQL/Mailpit volumes, loopback ports and a production frontend process |
| [Frontend Docker ignore rules](../../frontend/.dockerignore) | Excluded local environment files from images |
| [Ticket page](../../frontend/app/ticket/[accessToken]/page.tsx), [TicketClient.tsx](../../frontend/features/ticket/TicketClient.tsx) | Added authenticated browser loading and local QR generation |
| [TicketState.tsx](../../frontend/features/ticket/TicketState.tsx), [ticket types](../../frontend/types/ticket.ts) | Added sign-in state and safe return destination |
| [TicketView.tsx](../../frontend/features/ticket/TicketView.tsx), [ticket-date.ts](../../frontend/features/ticket/ticket-date.ts) | Preserved event wall time and displayed its meaning clearly |
| [Ticket adapter](../../frontend/services/ticket.service.ts) | Integrated JWT, endpoint, nested DTO, statuses, explicit mocks and no-store behavior |
| [Login.tsx](../../frontend/features/auth/login/Login.tsx) | Returned participants to their ticket, removed user logging and replaced an unnecessary `any` |
| [JoinForm.tsx](../../frontend/features/event_management/joinforum/JoinForm.tsx), [Join Form service](../../frontend/services/joinForm.service.ts) | Added real registration submission, preserved demos, removed private error dumps and corrected loading state |
| [Next configuration](../../frontend/next.config.ts) | Added the Docker backend proxy and excluded private ticket and login return URLs from development request logs |
| [package.json](../../frontend/package.json), [package-lock.json](../../frontend/package-lock.json) | Aligned lint configuration dependency and added the date test to the ticket test command |
| [Adapter tests](../../frontend/tests/ticket.service.test.ts), [date tests](../../frontend/tests/ticket.date.test.ts) | Added coverage for the integrated contract, authentication, privacy and timezone behavior |
| [QA runner](../../scripts/qa-ticket-journey.mjs) | Added repeatable local API/database/SMTP verification and a concurrent first-approval check |
| [Ticket API guide](tickets.md), [email setup](../ACCEPTANCE_EMAIL.md), [frontend README](../../frontend/README.md), [ticket frontend guide](../../frontend/features/ticket/README.md), this report | Replaced provisional contracts and recorded operation, testing and limitations |

## Checks actually executed

| Check | Result |
| --- | --- |
| Backend `mvn -B verify` using JDK 21 in the existing Maven test image | Passed: 55 tests, zero failures/errors; executable JAR packaged |
| Frontend `npm run test:ticket` | Passed: 27 tests |
| Frontend `npm run typecheck` | Passed |
| Frontend `npm run build` | Passed |
| ESLint across every changed frontend TypeScript file and ticket directory | Passed |
| Full frontend `npm run lint` | Failed: six errors and two warnings in unchanged files listed below |
| Main and QA Compose configuration validation | Passed; main example requires a locally supplied signing key for an actual deployment |
| QA Docker image builds and application startup | Passed |
| PostgreSQL/Mailpit runner `verify` | Passed: 10 checks after real browser Join Form submission |
| PostgreSQL/Mailpit runner `race` | Passed: simultaneous first approvals produced one ticket, one outbox row and one email |
| Browser ticket page | Passed: acceptance message, participant/event/location/time, sign-out isolation and login return |
| QR pixel decoding using jsQR 1.4.0 in the QA browser | Passed: decoded image equaled backend `qrToken` and differed from the access credential |
| Mobile viewport at 390 pixels | Passed: no horizontal overflow and QR present |
| Print media emulation | Passed: print button hidden and QR visible |
| Page privacy headers and invalid-link UI | Passed: no-store, no-referrer, noindex; invalid links displayed no QR |
| Git whitespace and conflict checks | Passed |

The PostgreSQL checks covered pending registration and answers, unauthorized approval, approval persistence, repeated/concurrent requests, HTML/plain-text email links, owner-only retrieval, invalid/QR tokens, revocation, rejected registration, SMTP outage and retry, mailbox retention, and absence of tested credentials from application logs.

Initial validation found stale generated route types, the broken lint dependency combination, a MockMvc security-context test setup error, and a CSS import unsupported by the plain Node test runner. Route types were regenerated, the dependency aligned, the security context restored within the test, and date formatting moved into a pure tested function. Final passing counts above supersede those failed intermediate runs.

## Remaining lint failures

These files are unchanged from the backup branch. Existing issues became visible once the lint toolchain could run:

- [PageEvent.tsx](../../frontend/features/admin/events/PageEvent.tsx): state update directly from an effect.
- [ViewEvent.tsx](../../frontend/features/admin/events/ViewEvent.tsx): one unescaped apostrophe.
- [eventmodel.tsx](../../frontend/features/admin/events/eventmodel.tsx): two unescaped apostrophes.
- [ProtectedRoute.tsx](../../frontend/features/auth/ProtectedRoute.tsx): state update directly from an effect.
- [Register.tsx](../../frontend/features/auth/register/Register.tsx): an unnecessary `any`.
- Warnings: unused `Suspense` in the [administration layout](../../frontend/app/(administration)/layout.tsx), and location assignment in the [existing auth service](../../frontend/services/auth.service%20.ts).

Unrelated screens were left unchanged. Full repository lint remains a release-check limitation.

## Docker deployment and manual testing

The isolated Compose project is `eventina-ticket-qa`. Its frontend runs at `http://localhost:3100`, backend at `http://localhost:8180`, and Mailpit at `http://localhost:8125`. PostgreSQL has no published host port. All integration deployment and outage commands targeted this QA project; no integration command deleted an existing database or Docker volume. QA PostgreSQL and Mailpit volumes are retained; SMTP failure testing stops and starts only QA Mailpit.

From the repository root:

```powershell
docker compose -f docker-compose.qa.yml up -d --build
node scripts/qa-ticket-journey.mjs setup
```

Wait for the frontend production build to finish. The setup command prints a synthetic participant email and Join Form URL. Sign in at port 3100 using that email and the public QA-only password `TicketQA!2026`. Open the printed Join Form URL, fill in both questions and submit. The success message means that registration and answer requests completed.

```powershell
node scripts/qa-ticket-journey.mjs verify
node scripts/qa-ticket-journey.mjs race
```

`verify` expects a freshly submitted pending registration. It approves it with a synthetic organizer account, checks the database and email, temporarily revokes/restores its registration, checks a rejected registration, and deliberately interrupts/restores QA SMTP. `race` creates an additional synthetic participant to test two simultaneous first approvals. Neither command reads production environment settings or sends external mail.

Open Mailpit, select the participant's acceptance email and open **View My Ticket**. Sign in with the same participant account if prompted. Check the acceptance message, event details, QR and print action. A QR reader should decode the separate QR credential. Sign out and reopen the link to confirm that no ticket details appear before login.

For a new run, execute `setup` again and submit the new form. It creates fresh test records without deleting earlier data. To stop QA while retaining its data:

```powershell
docker compose -f docker-compose.qa.yml stop
```

Local fixture files containing synthetic JWTs remain under the ignored backend build output directory. They are excluded from commits and this report.

## Limits and checks not executed

Production SMTP, real participant delivery, bounces and external mailbox acceptance were intentionally not tested. The PostgreSQL deployment used Hibernate schema updates; manual SQL migration deployment with schema updates disabled was not exercised. No physical printer, paper QR scan, or mobile device camera was used; QR pixels were decoded in the browser and print CSS was emulated.

Organizer access is role-wide because the existing event model has no organizer ownership relation. No admission-scanning/check-in API or registration rejection endpoint was added. Rejected/revoked scenarios used controlled status changes only in the isolated QA database. Existing admin navigation placeholders, mock event header/sidebar data and unrelated missing pages remain.

Registration creation and answer submission remain separate API requests. An answer failure can leave a pending registration; atomic rollback of both requests and recovery after a page reload are outside this integration.

SMTP delivery is at least once across a process crash after SMTP accepts a message but before the database records `SENT`; ordinary repeats and concurrent workers are protected. Printed QR credentials require a future server-side admission check to enforce revocation and prevent reuse. The existing browser JWT storage strategy is preserved.

## Acceptance-link follow-up: 29 November 2026

Investigated a reported **Ticket not found** screen after opening an acceptance email. The current synthetic participant's ticket is confirmed and returns HTTP 200 for its owner. Tickets belonging to the separate race and SMTP-failure test accounts return HTTP 404 when requested by the main participant, as required by the ownership rule. The exact recipient selected in the reported screenshot was not confirmed, so an account mismatch is a verified explanation, not a confirmed diagnosis of that screenshot.

Reproduced and fixed a separate sign-in bug: the shared Axios interceptor attached the previous session JWT to public login and signup requests. An expired JWT could cause Spring Security to reject valid credentials before the login controller ran. These two requests now omit authorization headers, including explicitly supplied stale headers; protected requests continue to use the existing session JWT. No dependency or backend authorization rule changed.

The ticket error screen now explains the account requirement and offers **Sign in with another account**, preserving the validated ticket return path. Invalid links and other participants' tickets continue to reveal no owner details or QR.

Follow-up files:

| File | Change |
| --- | --- |
| [api.ts](../../frontend/services/api.ts) | Omit stale session authorization on credential-based authentication requests |
| [TicketState.tsx](../../frontend/features/ticket/TicketState.tsx) | Explain possible account mismatch and provide sign-in recovery |
| [api-auth.test.ts](../../frontend/tests/api-auth.test.ts) | Regression coverage for login, signup and protected request authentication |
| [package.json](../../frontend/package.json) | Include the authentication regression tests in the ticket test command |
| [Ticket frontend guide](../../frontend/features/ticket/README.md) | Document account recovery and separate QA email recipients |
| This report | Record follow-up evidence and distinguish it from the original integration checks |

Checks actually executed for this follow-up:

| Check | Result |
| --- | --- |
| New authentication regression tests before the fix | Two failures reproduced the bug; protected-request test passed |
| Complete frontend ticket test command after the fix | Passed: 30 tests, zero failures |
| TypeScript check | Passed |
| ESLint for the three changed TypeScript/TSX files | Passed |
| Local production build | Passed; existing multiple-lockfile workspace-root warning remains |
| QA Docker rebuild and production frontend startup | Passed; only the QA frontend container was recreated, PostgreSQL/Mailpit data retained |
| Browser login with a deliberately stale stored token | First submission returned HTTP 200, sent no Authorization header, and returned to the approved ticket |
| Browser owner ticket and QR decoding | Passed: correct participant/event details; decoded PNG matched backend `qrToken` and differed from the access credential |
| Browser account switch | Passed: another participant saw no owner name or QR; recovery link returned the owner to the same approved ticket |
| Invalid-link UI | Passed: generic error and recovery action, no QR |
| API/page privacy | Passed: both responses used `no-store`; page retained `no-referrer` |
| Git whitespace validation | Passed |

Backend tests and the complete registration/SMTP outage journey were not rerun for these frontend-only edits. Their earlier results remain recorded above. Full repository lint was not rerun; its six existing errors and two warnings remain unresolved. Production SMTP and real participant email delivery remain untested. No push, protected-branch change, database deletion or Docker volume deletion was performed.

To retest this issue, select an acceptance email in QA Mailpit and sign in on port 3100 using that exact recipient's account and the public QA-only password `TicketQA!2026`. If a different account is already signed in, use **Sign in with another account**. The `race-` and `failure-` messages belong to different accounts from the main `participant-` message.
