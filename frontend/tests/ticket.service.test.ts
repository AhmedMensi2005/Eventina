import assert from "node:assert/strict";
import { beforeEach, afterEach, test, mock } from "node:test";
import { getTicket } from "../services/ticket.service";

const approved = {
  status: "APPROVED",
  participantName: "Amira Ben Salem",
  eventTitle: "Creative Gathering",
  startsAt: "2027-06-19T09:30:00+01:00",
  location: "Tunis",
  timeZone: "Africa/Tunis",
  qrToken: "qr-secret-different-from-access-token",
};

const originalEnvironment = { ...process.env };
beforeEach(() => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    TICKET_USE_MOCKS: "false",
    TICKET_API_URL: "http://spring.test/api/tickets/",
  });
});
afterEach(() => {
  mock.restoreAll();
  for (const key of ["NODE_ENV", "TICKET_USE_MOCKS", "TICKET_API_URL"]) {
    if (originalEnvironment[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnvironment[key];
  }
});

function respond(body: unknown, status = 200) {
  return mock.method(globalThis, "fetch", async () =>
    Response.json(body, { status }),
  );
}

test("fetches the encoded access token without caching and preserves the backend QR token", async () => {
  const fetchMock = respond({ ...approved, email: "private@example.com" });
  const result = await getTicket("access+token/part?x=1");
  assert.deepEqual(result, {
    state: "approved",
    ticket: approved,
    isMock: false,
  });
  const args = fetchMock.mock.calls[0].arguments as unknown as [
    string,
    RequestInit,
  ];
  assert.equal(
    args[0],
    "http://spring.test/api/tickets/access%2Btoken%2Fpart%3Fx%3D1",
  );
  assert.equal(args[1].cache, "no-store");
  assert.equal(args[1].redirect, "error");
  assert.ok(args[1].signal instanceof AbortSignal);
  assert.equal(
    "email" in (result.state === "approved" ? result.ticket : {}),
    false,
  );
});

for (const [status, state] of [
  [400, "invalid"],
  [401, "invalid"],
  [404, "invalid"],
  [410, "revoked"],
  [403, "error"],
  [429, "error"],
  [500, "error"],
] as const) {
  test(`maps HTTP ${status} to ${state} without displaying a QR code`, async () => {
    respond(approved, status);
    assert.deepEqual(await getTicket("access-token"), { state });
  });
}

for (const [status, state] of [
  ["REVOKED", "revoked"],
  ["PENDING", "invalid"],
  ["REJECTED", "invalid"],
  ["INVALID", "invalid"],
] as const) {
  test(`handles a ${status} JSON response without displaying participant data`, async () => {
    respond({ ...approved, status });
    assert.deepEqual(await getTicket("access-token"), { state });
  });
}

for (const [name, body] of [
  ["missing fields", { status: "APPROVED" }],
  ["unrecognized status", { ...approved, status: "ACTIVE" }],
  ["empty participant", { ...approved, participantName: " " }],
  ["invalid date", { ...approved, startsAt: "not-a-date" }],
  ["date without offset", { ...approved, startsAt: "2027-06-19T09:30:00" }],
  ["invalid time zone", { ...approved, timeZone: "invalid/zone" }],
  ["empty QR token", { ...approved, qrToken: "" }],
  ["oversize multibyte QR token", { ...approved, qrToken: "é".repeat(751) }],
  ["null payload", null],
] as const) {
  test(`rejects ${name} as an API error`, async () => {
    respond(body);
    assert.deepEqual(await getTicket("access-token"), { state: "error" });
  });
}

test("accepts an omitted event time zone for UTC display", async () => {
  const ticket = { ...approved, timeZone: undefined };
  respond(ticket);
  assert.equal((await getTicket("access-token")).state, "approved");
});

test("handles unreachable API, timeouts, and malformed JSON", async () => {
  for (const error of [
    new TypeError("network failed"),
    new DOMException("timeout", "TimeoutError"),
  ]) {
    const fetchMock = mock.method(globalThis, "fetch", async () => {
      throw error;
    });
    assert.deepEqual(await getTicket("access-token"), { state: "error" });
    fetchMock.mock.restore();
  }
  mock.method(globalThis, "fetch", async () => new Response("not JSON"));
  assert.deepEqual(await getTicket("access-token"), { state: "error" });
});

test("rejects malformed access tokens before contacting the API", async () => {
  const fetchMock = respond(approved);
  for (const token of [
    "",
    " ",
    "line\nbreak",
    "with space",
    "x".repeat(2049),
  ]) {
    assert.deepEqual(await getTicket(token), { state: "invalid" });
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("uses explicit demo scenarios only in development", async () => {
  Object.assign(process.env, {
    NODE_ENV: "development",
    TICKET_USE_MOCKS: "true",
  });
  delete process.env.TICKET_API_URL;
  const fetchMock = respond(approved);
  const result = await getTicket("demo-approved");
  assert.equal(result.state, "approved");
  assert.ok(result.state === "approved" && result.isMock);
  assert.deepEqual(await getTicket("demo-revoked"), { state: "revoked" });
  assert.deepEqual(await getTicket("demo-error"), { state: "error" });
  assert.deepEqual(await getTicket("demo-invalid"), { state: "invalid" });
  assert.deepEqual(await getTicket("random-token"), { state: "invalid" });
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("production cannot expose mock tickets even when the mock flag is enabled", async () => {
  Object.assign(process.env, {
    NODE_ENV: "production",
    TICKET_USE_MOCKS: "true",
  });
  const fetchMock = respond(null, 404);
  assert.deepEqual(await getTicket("demo-approved"), { state: "invalid" });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("configuring an endpoint or explicitly disabling mocks uses the real adapter in development", async () => {
  Object.assign(process.env, {
    NODE_ENV: "development",
    TICKET_USE_MOCKS: "true",
  });
  const fetchMock = respond(approved);
  assert.equal((await getTicket("real-token")).state, "approved");
  delete process.env.TICKET_API_URL;
  process.env.TICKET_USE_MOCKS = "false";
  assert.equal((await getTicket("real-token")).state, "approved");
  assert.equal(fetchMock.mock.callCount(), 2);
});
