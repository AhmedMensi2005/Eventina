import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTicketDate } from "../features/ticket/ticket-date";

test("backend wall time stays unchanged across viewer zones and daylight-saving transitions", () => {
  const originalZone = process.env.TZ;
  try {
    for (const zone of ["UTC", "America/Los_Angeles", "Europe/Paris"]) {
      process.env.TZ = zone;
      const result = formatTicketDate({ startsAt: "2027-03-14T02:30:00" });
      assert.equal(result.time, "02:30");
      assert.equal(result.date, "Sunday, 14 March 2027");
    }
  } finally {
    if (originalZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalZone;
  }
});

test("demo tickets retain explicit event timezone formatting", () => {
  const result = formatTicketDate({ startsAt: "2027-06-19T09:30:00+01:00", timeZone: "Africa/Tunis" });
  assert.ok(result.time.startsWith("09:30"));
  assert.equal(result.date, "Saturday, 19 June 2027");
});
