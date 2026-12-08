# Event loading and registration diagnostic report

> **Historical note:** the Mailpit-based QA harness and its Compose files were removed when Eventina moved all mail to the shared Gmail SMTP account. References below describe the original validation run; the main application now sends through Eventina Gmail. Current setup: [ACCEPTANCE_EMAIL.md](../ACCEPTANCE_EMAIL.md).

Initial diagnostic: 4 December 2026. Latest fixes and verification: 5 December 2026, Africa/Tunis.

Event loading and creation are repaired. Joining, registration approval, ticket issuance and acceptance email delivery were verified against PostgreSQL and Mailpit in the isolated QA stack. The main application's email delivery remains disabled by its existing configuration.

The fixes concern API serialization, a missing company association, TypeScript typing and frontend event/rendering wiring. Registration statuses, approval permissions, validation rules, ticket generation, email retry behavior and the visual design were not redesigned.

## Confirmed causes and fixes

### Pre push fixes on 5 December 2026

The later pre-push check found a registration controller regression: the participant-list endpoint declared the nested registration DTO while its service returned the flat participant DTO, decline returned a raw entity again, and registration no longer accepted existing clients' optional `userId`. [RegistrationController](../src/main/java/com/example/backend/registration/RegistrationController.java) now returns the correct flat list, maps decline to the safe nested DTO, and accepts either authenticated identity or the older explicit-ID request. Both request forms still pass through the existing ownership and role checks. Status transitions and approval permissions are unchanged.

The frontend state fixes initialize event filters from URL parameters instead of resetting them in a mount effect. Participant loading now ignores stale requests; selection handlers clear answers and action messages directly. The public catalogue initializes its clock with the event-loading result. Team modal fields reset only when their member changes. The route guard reads browser session state with `useSyncExternalStore`, retaining the unauthenticated server render and login redirect. Registration errors use a typed Axios response rather than `any`. Unescaped text, the image preview component and unused imports were corrected without disabling lint rules.

[The current-user DTO](../src/main/java/com/example/backend/user/dto/AuthUserResponse.java) now includes the `active` and `emailVerified` fields already expected by the frontend. Previously, the missing `active` field could make the missing-page redirect treat an active account as inactive and log it out. A backend regression test and a real browser missing-page redirect now verify this contract. The logout helper uses a supplied router callback rather than directly assigning an internal URL to `window.location`.

The administration layout already renders its navbar, so the duplicate navbar on the events page was removed. The Context tab now points to the existing `/contexte` route. No new statistics, description, scheduling or advanced form-persistence feature was introduced.

After the user requested the remaining problems be fixed, the lockfile was updated only for `cross-spawn` 7.0.6 to 7.1.2 and nested `minimatch` 11.0.9 to 11.0.10. These are transitive ESLint dependencies; declared application dependency ranges are unchanged. A fresh Docker installation reports zero npm audit vulnerabilities.

### Follow up on 5 December 2026

The same visible symptom returned for a different reason: `Eventina-postgres` was stopped (exit code 0), while the frontend was running and the backend kept restarting. Backend logs showed `UnknownHostException: db` and failed JPA initialization. This was a database availability failure, not a recurrence of the JSON serialization bug.

Started the existing database with `docker compose up -d db backend`. No data, volumes, application source or dependencies were changed for this recovery. After startup, an authenticated development administrator request to both `/api/events` and `/api/events/search` returned HTTP 200 and the 2 existing events, directly on port 8080 and through the frontend proxy on port 3000.

Start the complete application from the repository root with `docker compose up -d`, not just the frontend/backend containers. Check `docker compose ps -a`: the database must be running and healthy. The existing database restart policy is `unless-stopped`, so a deliberately stopped database may remain stopped until explicitly started. Refresh the browser after recovery; sign in again if its session has expired.

### Event lists could not produce valid JSON

The running backend logged `HttpMessageNotWritableException` with `Document nesting depth (501) exceeds the maximum allowed (500)`. Controllers returned JPA entities directly. Their bidirectional relationships form loops: event to company to events, and event to manager or organizer to events. This affects the list, search, detail and creation responses, not just the administration page.

Event endpoints now return [EventResponse](../src/main/java/com/example/backend/event/EventResponse.java), containing the existing frontend event fields and a scalar `companyId`. They do not serialize company or staff entity graphs. No database relationships were removed. The same problem affected event-specific Join Form questions; [QuestionResponse](../src/main/java/com/example/backend/question/QuestionResponse.java) preserves `id`, `content`, `type` and `event: { id }` without embedding the entire event graph.

A DTO, or data transfer object, is a deliberately limited API response. It lets the frontend receive the values it needs without walking all the database relationships.

### Event creation omitted the required company

The main backend logged PostgreSQL's `null value in column "company_id" of relation "events" violates not-null constraint`. The existing creation form sends event fields but no company, while the entity and database require one. All existing main-stack staff accounts checked had a company already assigned.

[EventService](../src/main/java/com/example/backend/event/EventService.java) now fills an omitted company from the authenticated administrator, manager or organizer's existing company. It does not choose the first company in the database, create a company, or weaken the database constraint. Existing API clients that explicitly send a company still work. If neither the payload nor the signed-in account supplies a company, creation returns HTTP 400 instead of failing at the database. Existing event validation and update behavior remain intact.

### The creation wizard submitted before final review

Browser testing showed that clicking Continue on step 2 also submitted the form as the button became the final submit button. React reused the same button element during the click. Distinct keys now identify the Continue and Create buttons, preventing that unintended submission.

The browser retest reached step 3 without creating an event, selected capacity 45 and Published, and created the event only after the explicit final click. The resulting card and database row retained those selections.

### Frontend checks found event integration blockers

The event search criteria object inferred `status` as any string instead of the existing `EventStatus` union. An explicit `EventSearchParams` type fixes compilation without changing filter values or behavior.

The production build also failed because the participant event detail page used `useParams()` outside a Suspense boundary with Cache Components enabled. The existing client content is now wrapped in Suspense, allowing the page to prerender its loading state and resolve the route at runtime. Event retrieval and page styling are unchanged.

## Verification results

| Check | Result |
| --- | --- |
| New backend event regressions before fixes | 12 failures or errors and 1 pass, including missing company and invalid response contracts |
| Backend suite after latest fixes | 77 tests passed, no failures or errors; includes 13 event API regressions and the account-state regression |
| Frontend service tests | All 34 passed, including authentication, real Join Form submission and ticket adapters |
| TypeScript in the Docker frontend | Passed |
| Full frontend lint | Passed with zero errors and zero warnings |
| npm dependency audit after fresh installation | Zero vulnerabilities |
| Frontend production build in QA | Passed after adding the event detail Suspense boundary; rebuilt successfully with the wizard fix |
| Backend Docker package build | Passed |
| Main backend and frontend proxy | Authenticated list and search both returned HTTP 200 and valid JSON for the 2 existing events |
| QA event administration in the browser | Existing events loaded; creation succeeded and updated the cards and counters |
| QA Join Form in the browser | Questions loaded; submitting answers displayed success and persisted a PENDING registration and both answers |
| QA participant review in the browser | Registrations loaded; organizer acceptance changed Pending to Accepted and displayed the queued-email confirmation |
| Browser approval persistence | Confirmed registration, exactly one ticket, exactly one delivery row with status SENT |
| QA API and SMTP journey | All 10 verification checks passed, plus the separate concurrent-first-approval check and 2 setup checks |
| Automated frontend proxy join | The new `join` command also passed with a separate synthetic participant and event |
| Script syntax and Git whitespace checks | Passed |

### Browser coverage on 5 December 2026

These checks used the QA stack and synthetic accounts. Main-stack login and event retrieval were also checked through the frontend proxy after loading the rebuilt backend. Physical printing and real-provider email delivery were not performed.

| Workflow | Browser result |
| --- | --- |
| Authentication | Wrong password rejected; administrator, organizer and participant logins worked; logout and signed-out administration redirects worked |
| Account registration | Password mismatch rejected; signup returned 201; the newly registered account could sign in |
| Event list | Search, category/month/draft/past filters and empty-state reset worked; search survived reload |
| Event creation | Missing fields and invalid dates rejected; final review did not submit early; uploaded cover, Published status and capacity 45 persisted |
| Public events | Draft event excluded; search and the real public event detail page worked |
| Form editor | Question text update returned 200 and survived reload |
| Join Form | Required answers enforced; registration and both answers returned 201; duplicate submission returned 409 |
| Participant review | Search and status filters worked; stored answers loaded; closing/reopening cleared the previous action error |
| Permissions | A participant's browser approval request returned 403 |
| Organizer approval | Browser action returned 200 and updated the list; PostgreSQL confirmed one ticket and one SENT delivery |
| Organizer decline | Browser action returned safe JSON and CANCELLED status; PostgreSQL confirmed no ticket or delivery row |
| Email inbox | Mailpit showed exactly one acceptance for the browser-approved participant and zero for the browser-declined participant |
| Ticket | Authorized staff and owning participant views loaded the QR image; signed-out view requested login and returned to the ticket after login |
| Ticket printing | Button invoked browser print and the ticket remained visible in print media; no printer job was sent |
| Ticket error handling | Simulated 503 displayed the retry state; retry made another request and an invalid link displayed Ticket not found |
| Schedule preview | Overlapping activity rejected; add, edit and second-day selection worked in memory only, as the existing page states |
| Latest navigation fixes | One administration navbar rendered; Context opened the existing page; an unknown route preserved the active session and redirected to events |

The API/SMTP verifier also passed its 10 checks plus concurrent first approval, including SMTP failure persistence and recovery without duplicate tickets or email. No database rows or Docker volumes were deleted for these checks.

The API/SMTP checks verified:

- A pending registration has answers but no ticket before approval.
- Participant and anonymous approval requests remain denied.
- Repeated and concurrent approvals produce one ticket and one queued email.
- Mailpit receives HTML and plain-text acceptance containing the event details and correct ticket URL.
- Ticket retrieval requires its owner or existing authorized staff; unauthorized, anonymous, invalid and QR-token-as-link requests remain denied.
- Cancelling a registration invalidates ticket access. Cancelled registrations cannot be approved and receive no email.
- An SMTP outage records a failed delivery without undoing approval or its ticket. Automatic retry sends one email after recovery.
- Tested authentication and ticket credentials do not appear in application logs.

## Email configuration and QA database

The main container has `ACCEPTANCE_EMAIL_ENABLED=false`, `SMTP_HOST=localhost` and `SMTP_PORT=587`. Delivery is therefore disabled, not proven against a real mail provider. Inside Docker, `localhost` means the backend container itself. Real delivery needs a reachable SMTP server and the existing settings described in [the acceptance email setup guide](../ACCEPTANCE_EMAIL.md). No live email delivery was enabled and no real recipients were contacted.

QA used Mailpit on the internal Docker network, with its local inbox at `http://localhost:8125`. The QA frontend is at `http://localhost:3100`; the QA backend is at `http://localhost:8180`.

The previously retained QA database predates the current required company and participant relationships. Its automatic schema update could not add required columns to populated tables, and backend startup failed. Rather than delete data or relax constraints, this diagnostic created a separate database, `eventina_qa_events_20261204`, inside the QA PostgreSQL service. Old database data and Docker volumes were retained. Synthetic accounts, registrations, events and emails remain in QA for inspection.

[The QA Compose configuration](../../docker-compose.qa.yml) and [QA runner](../../scripts/qa-ticket-journey.mjs) now support `EVENTINA_QA_DATABASE`, defaulting to the original `eventina_qa`. The runner accepts only names with the local QA prefix. The runner also creates a real organizer subtype row with a company, no longer calls the nonexistent `/join-forums` endpoint, waits for backend readiness, and offers a `join` command for the real registration/answers requests through the frontend proxy.

To repeat the API/database/SMTP verification from the repository root in PowerShell, with the QA database used here already created:

```powershell
$env:EVENTINA_QA_DATABASE = 'eventina_qa_events_20261204'
docker compose -f docker-compose.qa.yml up -d --build
node scripts/qa-ticket-journey.mjs setup
# Submit the printed Join Form URL as the synthetic participant, OR:
node scripts/qa-ticket-journey.mjs join
node scripts/qa-ticket-journey.mjs verify
node scripts/qa-ticket-journey.mjs race
```

Use either browser submission or `join`, not both for the same account/event: duplicate registration must still return 409. The verifier temporarily stops and restarts only QA Mailpit to test SMTP recovery. It never deletes volumes.

## Existing issues left unchanged

- Host TypeScript initially reported a missing local `lucide-react` installation. The declared dependency is present in Docker, where typechecking and production compilation passed. The latest verification used Docker's freshly installed locked dependencies.
- The event management header/sidebar and Context content still show demonstration details. The Description and Statistics routes remain unimplemented; their links can still yield 404 responses. The Context link itself is fixed. Replacing demo content or implementing missing pages requires feature work beyond this diagnostic's no-business-logic-change scope.
- The schedule remains an explicitly labelled in-memory preview. Advanced question input settings, choices and ordering remain frontend state rather than persisted backend fields, as the editor notes.
- The participant-facing event detail page currently has no join link. The verified Join Form is the existing `/admin/events/{id}/join-form` route. No new navigation or authorization policy was introduced.
- Registration creation and answer submission remain two separate requests. No transaction or retry redesign was introduced.

## Files changed by this diagnostic

| File | Change |
| --- | --- |
| [EventController.java](../src/main/java/com/example/backend/event/EventController.java) | Maps event responses to the safe DTO; preserves endpoint aliases and status codes |
| [EventResponse.java](../src/main/java/com/example/backend/event/EventResponse.java) | New finite event response with company ID instead of entity relationships |
| [EventService.java](../src/main/java/com/example/backend/event/EventService.java) | Resolves the missing creation company from the signed-in staff account |
| [QuestionController.java](../src/main/java/com/example/backend/question/QuestionController.java) | Maps question responses to the safe DTO |
| [QuestionResponse.java](../src/main/java/com/example/backend/question/QuestionResponse.java) | New question response retaining a minimal event reference |
| [EventApiIntegrationTests.java](../src/test/java/com/example/backend/event/EventApiIntegrationTests.java) | 13 regression cases for serialization, creation, validation, aliases, public access and question loading |
| [PageEvent.tsx](../../frontend/features/admin/events/PageEvent.tsx) | Adds the explicit existing search-criteria type |
| [eventmodel.tsx](../../frontend/features/admin/events/eventmodel.tsx) | Gives navigation and submit buttons different React keys |
| [Participant event detail page](../../frontend/app/(navigation)/events/[id]/page.tsx) | Adds Suspense around the runtime route hook |
| [docker-compose.qa.yml](../../docker-compose.qa.yml) | Allows a separate local QA database without deleting old volumes |
| [qa-ticket-journey.mjs](../../scripts/qa-ticket-journey.mjs) | Updates fixtures and endpoint checks to the current schema and real Join Form contract |
| [RegistrationController.java](../src/main/java/com/example/backend/registration/RegistrationController.java) | Correct participant-list DTO, safe decline response and compatible authenticated registration requests |
| [AuthUserResponse.java](../src/main/java/com/example/backend/user/dto/AuthUserResponse.java), [TicketApprovalJourneyTests.java](../src/test/java/com/example/backend/notification/TicketApprovalJourneyTests.java) | Account-state fields and a regression check for frontend redirects |
| [Participants page](../../frontend/app/(administration)/admin/events/[id]/participants/page.tsx) | Event-keyed state, cancellable loading and selection-based answer/message resets |
| [Public catalogue](../../frontend/app/(navigation)/page.tsx), [ProtectedRoute.tsx](../../frontend/features/auth/ProtectedRoute.tsx) | Remove effect-driven synchronous state updates without changing catalogue visibility or route permissions |
| [EditUserModal.tsx](../../frontend/features/admin/team/modals/EditUserModal.tsx), [Register.tsx](../../frontend/features/auth/register/Register.tsx) | Prop-driven form reset, escaped text and typed registration errors |
| [Administration layout](../../frontend/app/(administration)/layout.tsx), [ViewEvent.tsx](../../frontend/features/admin/events/ViewEvent.tsx), [Context placeholder](../../frontend/features/event_management/contexte/eventdetails.tsx) | Remove unused imports and escape display text |
| [Authentication service](../../frontend/services/auth.service%20.ts), [not-found.tsx](../../frontend/app/not-found.tsx) | Use a supplied router callback for logout |
| [Events page](../../frontend/app/(administration)/admin/events/page.tsx), [EventNavBar.tsx](../../frontend/features/event_management/event_layout/EventNavBar.tsx) | Remove the duplicated navbar and correct the Context route |
| [package-lock.json](../../frontend/package-lock.json) | Two targeted transitive dependency patches; declared dependencies unchanged |
| [This report](event-diagnostic-report.md) | Records causes, fixes, verification, limitations and reproduction steps |

Existing staged and unstaged work was preserved, including the event-model import casing correction already present when the diagnostic began. The main backend was rebuilt/recreated and the main frontend restarted to load the fixes and patched locked dependencies. No business tables were cleared, no Docker volumes were deleted, and no Git staging, commit, push, merge or reset was performed by this diagnostic.
