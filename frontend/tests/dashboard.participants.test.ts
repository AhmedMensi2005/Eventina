import assert from "node:assert/strict";
import { test } from "node:test";
import type { DashboardParticipant, EventPhase } from "../features/event_management/dashboard/dashboard.types";
import { filterParticipants, getPresence } from "../features/event_management/dashboard/participantFilters";

const participant = (
  firstName: string,
  status: DashboardParticipant["status"],
  checkedInAt: string | null,
): DashboardParticipant => ({
  registrationId: firstName.length,
  firstName,
  lastName: "Test",
  email: `${firstName.toLowerCase()}@example.test`,
  status,
  registeredAt: "2027-01-01T10:00:00",
  checkedInAt,
});

const arrived = participant("Amira", "CONFIRMED", "2027-01-15T09:05:00");
const expected = participant("Bilel", "CONFIRMED", null);
const pending = participant("Chaima", "PENDING", null);

test("presence follows the backend phase", () => {
  const phases: EventPhase[] = ["NOT_STARTED", "IN_PROGRESS", "ENDED", "CANCELLED"];

  assert.deepEqual(phases.map((phase) => getPresence(arrived, phase)), ["Present", "Present", "Present", "—"]);
  assert.deepEqual(phases.map((phase) => getPresence(expected, phase)), ["—", "Not arrived", "Absent", "—"]);
  assert.deepEqual(phases.map((phase) => getPresence(pending, phase)), ["—", "—", "—", "—"]);
});

test("participants are filtered by search and presence", () => {
  const all = [arrived, expected, pending];
  const names = (list: DashboardParticipant[]) => list.map((item) => item.firstName);

  assert.deepEqual(names(filterParticipants(all, "", "ALL")), ["Amira", "Bilel", "Chaima"]);
  assert.deepEqual(names(filterParticipants(all, "", "PRESENT")), ["Amira"]);
  assert.deepEqual(names(filterParticipants(all, "", "NOT_PRESENT")), ["Bilel"]);
  assert.deepEqual(names(filterParticipants(all, "  CHAIMA@ ", "ALL")), ["Chaima"]);
});
