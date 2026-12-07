import assert from "node:assert/strict";
import { test } from "node:test";
import { getColumns } from "../components/shared/charts/ColumnChart/columnChartGeometry";
import { getGroupedBars } from "../components/shared/charts/GroupedBarChart/groupedBarGeometry";
import {
  filterByState,
  getCountdown,
  rankEvents,
  toAttendanceGroups,
  toStateSegments,
} from "../features/admin/dashboard/companyDashboardData";
import type { CompanyEvent, EventState } from "../features/admin/dashboard/companyDashboard.types";

const event = (id: number, state: EventState, registrations: number, attendanceRate: number | null = null): CompanyEvent => ({
  id, title: `Event ${id}`, startsAt: "2027-01-15T09:00:00", state,
  registrations, accepted: registrations, capacity: 100, present: 0, attendanceRate,
});

test("company: countdown counts days, hours and minutes, never below zero", () => {
  assert.deepEqual(getCountdown("2027-01-20T20:42:00", "2027-01-15T12:00:00"), { days: "5", hours: "08", minutes: "42" });
  assert.deepEqual(getCountdown("2027-01-15T12:00:00", "2027-01-15T12:00:30"), { days: "0", hours: "00", minutes: "00" });
});

test("company: the donut always lists the five states", () => {
  assert.deepEqual(toStateSegments([], "PERCENTAGE").map((segment) => segment.displayValue), ["0%", "0%", "0%", "0%", "0%"]);
  const events = [event(1, "LIVE", 0), event(2, "DRAFT", 0)];
  assert.deepEqual(toStateSegments(events, "NUMBERS").map((segment) => segment.displayValue), ["1", "0", "0", "1", "0"]);
});

test("company: attendance keeps the first five events that have a rate", () => {
  const events = [event(1, "UPCOMING", 5), ...[2, 3, 4, 5, 6, 7].map((id) => event(id, "FINISHED", 5, 50))];
  assert.deepEqual(toAttendanceGroups(events).map((group) => group.id), ["2", "3", "4", "5", "6"]);
});

test("company: rankings leave out events without registrations", () => {
  const events = [event(1, "LIVE", 3), event(2, "LIVE", 0), event(3, "LIVE", 9)];
  assert.deepEqual(rankEvents(events, "MOST").map((item) => item.id), ["3", "1"]);
  assert.deepEqual(rankEvents(events, "LEAST").map((item) => item.id), ["1", "3"]);
});

test("company: the table filters by state", () => {
  const events = [event(1, "LIVE", 0), event(2, "DRAFT", 0)];
  assert.equal(filterByState(events, "ALL").length, 2);
  assert.deepEqual(filterByState(events, "DRAFT").map((item) => item.id), [2]);
});

test("charts: grouped bars share one scale and stay flat without data", () => {
  const group = (values: [number, number]) => ({ id: "a", label: "a", caption: "", values });
  assert.deepEqual(getGroupedBars([group([10, 5]), group([20, 0])]).map((item) => item.heights), [[50, 25], [100, 0]]);
  assert.deepEqual(getGroupedBars([group([0, 0])])[0].heights, [0, 0]);
});

test("charts: only the first best column is highlighted", () => {
  const items = [1, 4, 4].map((value, index) => ({ id: String(index), label: "", value }));
  assert.deepEqual(getColumns(items).map((column) => column.highlighted), [false, true, false]);
  assert.equal(getColumns([{ id: "a", label: "", value: 0 }])[0].highlighted, false);
});
