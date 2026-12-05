# Check-in frontend report

## Delivery

- Branch: `feature/check-in-ui`; based on `796140e`.
- Route: `/admin/events/[id]/check-ins`. The existing dynamic segment is `[id]`, so no conflicting `[eventId]` folder was introduced.
- Scope: frontend, tests and this report only. No backend, database, email, ticket issuance, or unrelated pages changed. No merge into develop/main.
- User approved the implementation plan and QR scanner dependency before implementation, and explicitly requested commit/push.

## Contract and integration

Implemented against Agent 1's [API contract](../api/CHECK_IN_API_CONTRACT.md), read from the sibling `featureevent-checkin-backend-implementation` worktree. Agent 1 owns that document; it is delivered with the backend branch, not duplicated here. The version reviewed identifies the endpoints as pending backend implementation. Both Agent 1 and Agent 3 were notified through their existing sessions.

| Operation | Contract endpoint |
| --- | --- |
| Verify, without consuming | `POST /api/events/{id}/check-ins/verify` |
| Confirm, revalidating on server | `POST /api/events/{id}/check-ins` |
| Search/paginated history | `GET /api/events/{id}/check-ins?page=0&size=20&search=...` |
| Event-wide statistics | `GET /api/events/{id}/check-ins/stats` |

The sole admission code is the backend's exact, case-sensitive, 43-character raw `qrToken`. Manual input trims surrounding whitespace only; QR and manual entry use the same workflow, sending `ticketCode` and `method` (`QR_SCAN` or `MANUAL_CODE`). The emailed access token/link is not an admission code. No new token format or endpoint was invented. The frontend does not decide eligibility; even malformed/nonexistent codes receive backend verification.

The service reuses the existing Axios instance and JWT interceptor. Unexpected data fails closed; responses must match the requested event and distinguish valid tickets from consumed tickets. Server error codes map to controlled messages, without echoing raw server text or credentials. Email is shown only when supplied by the authorized endpoint. No credentials are written to URLs, logs or browser storage by this feature.

## Modified files and decisions

| File | Responsibility |
| --- | --- |
| [route](../../frontend/app/(administration)/admin/events/[id]/check-ins/page.tsx) | Reads existing event route parameter; keys state by event to avoid cross-event leakage. |
| [CheckIns](../../frontend/features/event_management/check-ins/CheckIns.tsx) | Live event title, statistics/progress, refresh, manual entry, participant verification panel, explicit confirmation, search and paginated table; loading/error/empty/success states. |
| [styles](../../frontend/features/event_management/check-ins/CheckIns.module.css) | Existing Eventina colors/fonts/spacing; mobile stacking and horizontally scrollable table. |
| [QrScanner](../../frontend/features/event_management/check-ins/QrScanner.tsx) | Lazy-loads QR decoder; directly requests rear-preferred camera, preserves permission/busy errors, stops on detection/close/unmount and late permission grants. |
| [scanner lifecycle](../../frontend/features/event_management/check-ins/scanner-session.ts) | Testable start/dispose race handling and actionable camera error messages. |
| [workflow helpers](../../frontend/features/event_management/check-ins/check-in-utils.ts) | Single-flight submission guard and attendance timestamp display. |
| [API service](../../frontend/services/check-in.service.ts) | Centralized production requests, runtime response checks and typed errors. |
| [types](../../frontend/types/check-in.ts) | Request, participant verification, attendance, pagination and statistics models. |
| [event navigation](../../frontend/features/event_management/event_layout/EventNavBar.tsx) | Adds Check-ins tab; suppresses existing hardcoded demo header only on this route. |
| [event layout styles](../../frontend/app/(administration)/admin/events/[id]/layout.module.css) | Scoped check-in layout removes demo sidebar and uses available width; unrelated routes unchanged. |
| [unit tests](../../frontend/tests/check-in.test.ts) | Service contracts/errors, search, statistics, concurrency guard and scanner lifecycle. |
| [browser fixture](../../frontend/tests/check-in-fixture.mjs) | Explicit standalone local test server; never imported or selected by production code. |
| [package manifest](../../frontend/package.json), [lockfile](../../frontend/package-lock.json) | Approved QR scanner dependency and `test:check-in` command. |

The verification panel is a normal labelled section rather than a modal, avoiding a hidden focus trap. Focus moves to participant details; cancel/dismiss returns to manual entry. Rejected/used tickets have no confirm button. Confirmation disables controls and is protected by a synchronous ref-backed lock: this prevents two callbacks before React renders the disabled button. Verification is a snapshot, not a reservation; the server still enforces atomic consumption. A failed confirmation clears that snapshot and requires re-verification, since a timeout may occur after the server commits. No automatic confirmation retry or silent mock fallback exists.

Statistics deliberately distinguish all historical attendance from currently eligible attendance. Progress and remaining counts use the eligible population; cancelled registrations do not produce negative remaining counts or progress over 100%. Search is debounced and server-side across all pages, with stale requests aborted. Refresh and successful confirmation refresh both list and statistics; failures label retained data as potentially stale. Unauthorized responses clear participant data.

## Dependencies

- Added approved `qr-scanner` `^1.4.2`, resolved `1.4.2` (MIT).
- Transitive type dependency: `@types/offscreencanvas` `2019.7.3`.
- Existing `qrcode` remains the generator; no second generation or ticket format was added.
- Installation reported zero vulnerabilities. No test framework dependency added.

## Checks

| Check | Result |
| --- | --- |
| `npm run test:check-in` | 16/16 pass |
| `npm run test:ticket` | 30/30 pass |
| `node --import tsx --test tests/joinForm.service.test.ts` | 4/4 pass |
| `npm run typecheck` | Pass after correcting a test callback type |
| `npm run lint` | Pass |
| `npm run build` | Pass; check-in route present in generated route list |
| `git diff --check` | Pass |

An initial build/typecheck failed because the test passed overloaded `assert.fail` directly as an `(unknown) => void` callback. The callback was wrapped and subsequent checks passed.

Browser checks used a separately launched Next development server on port 3200 and the explicit local fixture on port 3201, not a production mock adapter:

- Page title, empty state, Check-ins link, participant details and manual verification.
- Verification alone left history empty; confirmation added the participant, cleared selection, and refreshed progress from 0% to 50%.
- Search by matching/nonmatching name, invalid ticket, already-used ticket with original timestamp and no confirm button.
- Duplicate consumed between verification/confirmation returned the correct duplicate message and removed confirmation.
- Backend 503 displayed a failure without substituting mock success.
- Camera permission denial displayed the specific error and manual fallback; closing removed the viewport.
- Actual QR decoding via a generated QR image on an animated canvas capture stream, confirmation with `QR_SCAN`, and all stream tracks ended after decoding.
- Mobile viewport 390×844: measured document width 375px, within the viewport; table scroll stays local. Desktop/table rendering checked before resizing.

Browser request interception initially timed out in the integrated browser tool. Tests were rerun successfully against the standalone fixture instead. The development console emitted Next's instant-navigation validation diagnostic for the existing event layout and its multiple-lockfile root warning. Production build succeeded; unrelated routing/build configuration was not changed. The QR library warns about HTTP even on localhost; localhost scanning was verified successfully.

## Reproduce browser fixture

1. From the frontend directory: `node tests/check-in-fixture.mjs`.
2. In another PowerShell: `$env:NEXT_PUBLIC_API_URL='http://localhost:3201'; npm run dev -- --port 3200`.
3. In that test origin only, set `localStorage.access_token` to a dummy value such as `browser-test-only`; visit `/admin/events/8/check-ins`. The fixture does not authenticate and must never be deployed.
4. Normal code: `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq`. Test-only errors: `invalid`, `wrong`, `pending`, `revoked`, `forbidden`, `network`; `race` verifies then returns duplicate on confirmation. `GET http://localhost:3201/__reset` resets fixture attendance; `/__qr` returns a generated QR data URL.
5. Stop both servers and remove the temporary environment override before production/backend integration. No test server remains running after this session's checks.

## Agent 3 remaining integration tasks

1. Integrate Agent 1's backend and authoritative contract; exercise the real verify/confirm/list/stats endpoints with real organizer/admin JWTs. Live backend endpoint tests were unavailable here because the reviewed contract marks implementation pending.
2. Configure the established `NEXT_PUBLIC_API_URL`/proxy base consistently with the backend's `/api` prefix. This feature deliberately does not alter global rewrites.
3. Verify assigned organizer/company-scoped administrator permissions, unauthorized email suppression, actual registration eligibility and cancellation, two-operator contention, and database-backed statistics/pagination against the real server. Frontend fixtures cannot prove server authorization or atomicity.
4. Ensure HTTPS in deployment (or localhost in development), camera Permissions-Policy allowing the origin, and same-origin decoder worker assets. Test physical iOS/Android rear cameras and desktop permission prompts; the virtual-camera test does not replace physical-device QA.
5. The existing participant ticket UI shows the QR but not a copyable manual admission code. If the product requires that fallback for participants, expose/copy the same `qrToken` in a separately scoped ticket-page change; do not reuse the access token or invent a short code.
6. Consider the existing Next development instant-navigation diagnostic separately; no unrelated configuration change was made here.
