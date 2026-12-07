import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { AxiosError } from "axios";
import api from "../services/api";
import { CheckInError, checkInService } from "../services/check-in.service";
import { cameraErrorMessage, startScannerSession } from "../features/event_management/check-ins/scanner-session";
import { createSubmissionGuard, usedTicketMessage } from "../features/event_management/check-ins/check-in-utils";

const original = api.defaults.adapter;
afterEach(() => { api.defaults.adapter = original; });
const checkIn = { id: 41, checkedInAt: "2026-12-05T19:25:30Z", method: "QR_SCAN", performedBy: { id: 12, fullName: "Alex Organizer" } };
const ticket = { eventId: 8, ticketId: 10, registrationId: 20, registrationStatus: "CONFIRMED", registeredAt: "2026-12-01T10:30:00", ticketStatus: "VALID", participant: { id: 30, firstName: "Sam", lastName: "Example", fullName: "Sam Example", email: "sam@example.test" }, checkIn: null };
const input = { ticketCode: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq", method: "MANUAL_CODE" as const };
function respond(data: unknown) {
  api.defaults.adapter = async (config) => ({ data, status: 200, statusText: "OK", headers: {}, config });
}

test("verification preserves the raw credential, method and exact contract endpoint without consuming", async () => {
  const calls: string[] = [];
  api.defaults.adapter = async (config) => {
    calls.push(config.url!);
    assert.equal(config.method, "post");
    assert.deepEqual(JSON.parse(config.data), input);
    return { data: ticket, status: 200, statusText: "OK", headers: {}, config };
  };
  assert.equal((await checkInService.verify(8, input)).ticketStatus, "VALID");
  assert.deepEqual(calls, ["/api/events/8/check-ins/verify"]);
});
test("explicit confirmation uses the same credential and requires consumed response", async () => {
  respond({ ...ticket, ticketStatus: "CHECKED_IN", checkIn });
  assert.equal((await checkInService.confirm(8, input)).checkIn?.checkedInAt, checkIn.checkedInAt);
  respond(ticket);
  await assert.rejects(checkInService.confirm(8, input), { code: "INVALID_RESPONSE" });
});
test("used tickets remain consumed and retain original timestamp", async () => {
  respond({ ...ticket, registrationStatus: "CANCELLED", ticketStatus: "CHECKED_IN", checkIn });
  const result = await checkInService.verify(8, input);
  assert.equal(result.ticketStatus, "CHECKED_IN");
  assert.match(usedTicketMessage(result.checkIn), /already used/);
  assert.equal(result.checkIn?.checkedInAt, checkIn.checkedInAt);
});
for (const code of ["INVALID_TICKET", "WRONG_EVENT", "REGISTRATION_NOT_APPROVED", "TICKET_REVOKED", "ALREADY_CHECKED_IN", "FORBIDDEN"]) {
  test(`backend ${code} is mapped without leaking response messages or ticket credentials`, async () => {
    api.defaults.adapter = async (config) => {
      throw new AxiosError("failed", "ERR_BAD_REQUEST", config, undefined, {
        data: { code, message: input.ticketCode, checkIn: code === "ALREADY_CHECKED_IN" ? checkIn : null },
        status: code === "FORBIDDEN" ? 403 : 409, statusText: "Error", headers: {}, config,
      });
    };
    await assert.rejects(checkInService.confirm(8, input), (error: unknown) => {
      assert.ok(error instanceof CheckInError);
      assert.equal(error.code, code);
      assert.ok(!error.message.includes(input.ticketCode));
      if (code === "ALREADY_CHECKED_IN") assert.equal(error.checkIn?.checkedInAt, checkIn.checkedInAt);
      return true;
    });
  });
}
test("401 without JSON and network failures are handled without mock fallback", async () => {
  api.defaults.adapter = async (config) => { throw new AxiosError("unauthenticated", "ERR_BAD_REQUEST", config, undefined, { status: 401, statusText: "Unauthorized", data: "", config, headers: {} }); };
  await assert.rejects(checkInService.verify(8, input), { code: "UNAUTHENTICATED" });
  api.defaults.adapter = async () => { throw new AxiosError("Network Error", "ERR_NETWORK"); };
  await assert.rejects(checkInService.verify(8, input), { code: "SERVICE_ERROR" });
});
test("malformed and cross-event responses fail closed", async () => {
  for (const data of [null, {}, { ...ticket, eventId: 9 }, { ...ticket, registrationStatus: "PENDING" }, { ...ticket, ticketStatus: "CHECKED_IN" }]) {
    respond(data);
    await assert.rejects(checkInService.verify(8, input), { code: "INVALID_RESPONSE" });
  }
  await assert.rejects(checkInService.verify(NaN, input), { code: "INVALID_REQUEST" });
});
test("server-side participant search and pagination use contract parameters", async () => {
  api.defaults.adapter = async (config) => {
    assert.equal(config.url, "/api/events/8/check-ins");
    assert.deepEqual(config.params, { page: 2, size: 20, search: "Sam" });
    return { data: { content: [{ ...ticket, ticketStatus: "CHECKED_IN", checkIn }], page: 2, size: 20, totalElements: 41, totalPages: 3 }, status: 200, statusText: "OK", headers: {}, config };
  };
  assert.equal((await checkInService.list(8, 2, "Sam")).totalElements, 41);
});
test("eligible statistics preserve distinct historical counts after cancellation", async () => {
  const stats = { eventId: 8, totalEligibleParticipants: 1, totalCheckedInParticipants: 2, eligibleCheckedInParticipants: 1, remainingEligibleParticipants: 0, attendancePercentage: 100 };
  respond(stats);
  assert.deepEqual(await checkInService.stats(8), stats);
  respond({ ...stats, attendancePercentage: 200 });
  await assert.rejects(checkInService.stats(8), { code: "INVALID_RESPONSE" });
});
test("submission lock prevents simultaneous scan/manual/confirm actions and releases on failure", async () => {
  const guard = createSubmissionGuard();
  let finish!: () => void;
  let count = 0;
  const first = guard.run(async () => { count++; await new Promise<void>((resolve) => { finish = resolve; }); });
  await guard.run(async () => { count++; });
  assert.equal(count, 1);
  finish(); await first;
  await assert.rejects(guard.run(async () => { throw new Error("failure"); }));
  await guard.run(async () => { count++; });
  assert.equal(count, 2);
});
test("scanner closes on unmount including late camera permission grants", async () => {
  let finish!: () => void;
  let destroyed = 0;
  const stop = startScannerSession({ start: () => new Promise<void>((resolve) => { finish = resolve; }), destroy: () => { destroyed++; } }, (error) => assert.fail(String(error)));
  stop(); assert.equal(destroyed, 1);
  finish(); await Promise.resolve(); assert.equal(destroyed, 2);
});
test("scanner startup failures stop camera and expose manual fallback", async () => {
  let destroyed = false;
  let message = "";
  startScannerSession({ start: async () => { throw new DOMException("Denied", "NotAllowedError"); }, destroy: () => { destroyed = true; } }, (error) => { message = cameraErrorMessage(error); });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.ok(destroyed); assert.match(message, /permission was denied/); assert.match(message, /manually/);
  assert.match(cameraErrorMessage(new DOMException("", "NotFoundError")), /No camera/);
  assert.match(cameraErrorMessage(new DOMException("", "NotReadableError")), /busy/);
});
