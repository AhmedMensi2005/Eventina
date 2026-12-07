import assert from "node:assert/strict";
import { beforeEach, afterEach, test, mock } from "node:test";
import { getTicket } from "../services/ticket.service";

const backendTicket = {
  registrationStatus: "CONFIRMED",
  accessToken: "private-access-credential",
  participant: { firstName: "Amira", lastName: "Ben Salem", email: "private@example.test" },
  event: { title: "Creative Gathering", startsAt: "2027-06-19T09:30:00", location: "Tunis" },
  qrToken: "qr-secret-different-from-access-token",
};
const approved = {
  status: "APPROVED", participantName: "Amira Ben Salem", eventTitle: "Creative Gathering",
  startsAt: "2027-06-19T09:30:00", location: "Tunis", qrToken: backendTicket.qrToken,
};
const environmentKeys = ["NODE_ENV", "NEXT_PUBLIC_TICKET_USE_MOCKS", "TICKET_API_URL", "NEXT_PUBLIC_API_URL"];
const originalEnvironment = { ...process.env };
beforeEach(() => {
  Object.assign(process.env, {
    NODE_ENV: "test", NEXT_PUBLIC_TICKET_USE_MOCKS: "false", TICKET_API_URL: "http://spring.test/api/tickets/",
  });
});
afterEach(() => {
  mock.restoreAll();
  for (const key of environmentKeys) {
    if (originalEnvironment[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnvironment[key];
  }
});
function respond(body: unknown, status = 200) {
  return mock.method(globalThis, "fetch", async () => Response.json(body, { status }));
}
const fetchTicket = (token = "access-token") => getTicket(token, "test.jwt.credential");

test("adapts the Spring DTO, authenticates, avoids caching, and preserves the separate QR token", async () => {
  const fetchMock = respond(backendTicket);
  const result = await fetchTicket("access+token/part?x=1");
  assert.deepEqual(result, { state: "approved", ticket: approved, isMock: false });
  const [url, options] = fetchMock.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(url, "http://spring.test/api/tickets/access%2Btoken%2Fpart%3Fx%3D1");
  assert.equal(options.cache, "no-store");
  assert.equal(options.redirect, "error");
  assert.deepEqual(options.headers, { Accept: "application/json", Authorization: "Bearer test.jwt.credential" });
  assert.ok(options.signal instanceof AbortSignal);
  assert.ok(result.state === "approved");
  assert.equal("email" in result.ticket, false);
  assert.equal("accessToken" in result.ticket, false);
});

test("requires sign-in before fetching and uses the Docker proxy by default", async () => {
  const fetchMock = respond(backendTicket);
  assert.deepEqual(await getTicket("access-token"), { state: "unauthenticated" });
  assert.equal(fetchMock.mock.callCount(), 0);
  delete process.env.TICKET_API_URL;
  delete process.env.NEXT_PUBLIC_API_URL;
  await fetchTicket();
  assert.equal((fetchMock.mock.calls[0].arguments as unknown[])[0], "/api/backend/api/tickets/access-token");
});
for (const [status, state] of [
  [400, "invalid"], [401, "unauthenticated"], [403, "invalid"], [404, "invalid"],
  [410, "revoked"], [429, "error"], [500, "error"],
] as const) {
  test("maps HTTP " + status + " to " + state, async () => {
    respond(backendTicket, status);
    assert.deepEqual(await fetchTicket(), { state });
  });
}
for (const [registrationStatus, state] of [["CANCELLED", "revoked"], ["PENDING", "invalid"], ["UNKNOWN", "error"]] as const) {
  test("handles registration status " + registrationStatus, async () => {
    respond({ ...backendTicket, registrationStatus });
    assert.deepEqual(await fetchTicket(), { state });
  });
}
for (const [name, body] of [
  ["missing participant", { ...backendTicket, participant: null }],
  ["empty participant", { ...backendTicket, participant: { firstName: " ", lastName: "Name" } }],
  ["invalid date", { ...backendTicket, event: { ...backendTicket.event, startsAt: "not-a-date" } }],
  ["invented timezone", { ...backendTicket, event: { ...backendTicket.event, startsAt: "2027-06-19T09:30:00Z" } }],
  ["missing event", { ...backendTicket, event: undefined }],
  ["empty QR token", { ...backendTicket, qrToken: "" }],
  ["oversize multibyte QR token", { ...backendTicket, qrToken: "é".repeat(751) }],
  ["null payload", null],
] as const) {
  test("rejects " + name, async () => {
    respond(body);
    assert.deepEqual(await fetchTicket(), { state: "error" });
  });
}
test("preserves PostgreSQL fractional local timestamps", async () => {
  respond({ ...backendTicket, event: { ...backendTicket.event, startsAt: "2027-06-19T09:30:00.123456" } });
  const result = await fetchTicket();
  assert.ok(result.state === "approved");
  assert.equal(result.ticket.startsAt, "2027-06-19T09:30:00.123456");
});
test("handles unreachable APIs, timeouts, and malformed JSON", async () => {
  for (const error of [new TypeError("network failed"), new DOMException("timeout", "TimeoutError")]) {
    const fetchMock = mock.method(globalThis, "fetch", async () => { throw error; });
    assert.deepEqual(await fetchTicket(), { state: "error" });
    fetchMock.mock.restore();
  }
  mock.method(globalThis, "fetch", async () => new Response("not JSON"));
  assert.deepEqual(await fetchTicket(), { state: "error" });
});
test("rejects malformed access tokens before contacting the API", async () => {
  const fetchMock = respond(backendTicket);
  for (const token of ["", " ", "line\nbreak", "with space", "x".repeat(2049)])
    assert.deepEqual(await fetchTicket(token), { state: "invalid" });
  assert.equal(fetchMock.mock.callCount(), 0);
});
test("development mocks require explicit opt-in and recognize only demo tokens", async () => {
  Object.assign(process.env, { NODE_ENV: "development", NEXT_PUBLIC_TICKET_USE_MOCKS: "true" });
  delete process.env.TICKET_API_URL;
  const fetchMock = respond(backendTicket);
  const result = await getTicket("demo-approved");
  assert.ok(result.state === "approved" && result.isMock);
  assert.deepEqual(await getTicket("demo-revoked"), { state: "revoked" });
  assert.deepEqual(await getTicket("random-token"), { state: "invalid" });
  assert.equal(fetchMock.mock.callCount(), 0);
  delete process.env.NEXT_PUBLIC_TICKET_USE_MOCKS;
  assert.deepEqual(await getTicket("demo-approved"), { state: "unauthenticated" });
});
test("production never exposes demo tickets", async () => {
  Object.assign(process.env, { NODE_ENV: "production", NEXT_PUBLIC_TICKET_USE_MOCKS: "true" });
  respond(null, 404);
  assert.deepEqual(await fetchTicket("demo-approved"), { state: "invalid" });
});
