import assert from "node:assert/strict";
import { test } from "node:test";
import { toRegistrationPoints, toStatusSegments } from "../features/event_management/dashboard/chartData";
import type { DashboardSession } from "../features/event_management/dashboard/dashboard.types";
import { getDayNumbers, resolveDay, selectSessions } from "../features/event_management/dashboard/sessionFilters";

const session = (id: number, day: number, durationMinutes: number): DashboardSession =>
  ({ id, title: `S${id}`, day, durationMinutes });

const sessions = [
  session(1, 1, 90), session(2, 1, 30), session(3, 1, 60), session(4, 2, 120),
  session(5, 2, 45), session(6, 2, 60), session(7, 3, 15),
];
const ids = (list: DashboardSession[]) => list.map((item) => item.id);

test("sessions: only the 5 longest or shortest, equal durations in schedule order", () => {
  assert.deepEqual(ids(selectSessions(sessions, "LONGEST", "ALL")), [4, 1, 3, 6, 5]);
  assert.deepEqual(ids(selectSessions(sessions, "SHORTEST", "ALL")), [7, 2, 5, 3, 6]);
  // Sorting must not reorder the data received from the backend.
  assert.deepEqual(ids(sessions), [1, 2, 3, 4, 5, 6, 7]);
});

test("sessions: filtered by day, empty when there is nothing to show", () => {
  assert.deepEqual(ids(selectSessions(sessions, "LONGEST", 2)), [4, 6, 5]);
  assert.deepEqual(selectSessions(sessions, "LONGEST", 4), []);
  assert.deepEqual(selectSessions([], "SHORTEST", "ALL"), []);
});

test("day filter: one option per event day, a removed day falls back to the whole event", () => {
  assert.deepEqual(getDayNumbers(3), [1, 2, 3]);
  assert.equal(resolveDay(2, 3), 2);
  assert.equal(resolveDay(3, 2), "ALL");
  assert.equal(resolveDay("ALL", 1), "ALL");
});

test("status: the legend shows percentages or numbers, with Eventina colours", () => {
  const byStatus = {
    accepted: { count: 60, percentage: 80 },
    pending: { count: 10, percentage: 13 },
    refused: { count: 5, percentage: 7 },
  };

  assert.deepEqual(toStatusSegments(byStatus, "PERCENTAGE").map((s) => s.displayValue), ["80%", "13%", "7%"]);
  assert.deepEqual(toStatusSegments(byStatus, "NUMBERS").map((s) => s.displayValue), ["60", "10", "5"]);
  assert.deepEqual(
    toStatusSegments(byStatus, "NUMBERS").map((s) => s.color),
    ["var(--color-primary)", "var(--color-accent)", "var(--color-highlight)"],
  );
});

test("time axis: hours for the last day, dates for the longer ranges", () => {
  const hours = [{ start: "2027-01-14T23:00:00", count: 1 }, { start: "2027-01-15T00:00:00", count: 0 }];
  const days = [{ start: "2027-01-14T00:00:00", count: 2 }, { start: "2027-01-15T00:00:00", count: 0 }];

  assert.deepEqual(toRegistrationPoints(hours, "lastDay").map((p) => p.label), ["23h", "Now"]);
  assert.deepEqual(toRegistrationPoints(days, "last7Days"), [{ label: "14 Jan", value: 2 }, { label: "15 Jan", value: 0 }]);
  assert.deepEqual(toRegistrationPoints(days, "lastMonth").map((p) => p.label), ["14 Jan", "15 Jan"]);
});
