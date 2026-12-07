import { formatDay } from "../../event_management/dashboard/formatDateTime";
import type { TimeBucket } from "../../event_management/dashboard/dashboard.types";
import type { CompanyEvent, CompanyRange, EventState } from "./companyDashboard.types";
import { EVENT_STATES } from "./eventStates";

// Prepares backend figures for the cards of the company dashboard.
export type StatusDisplay = "PERCENTAGE" | "NUMBERS";
export type RankingOrder = "MOST" | "LEAST";
export type StateFilter = "ALL" | EventState;

// Backend times are already Tunisian local time: format them without converting.
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })
    .format(new Date(`${value.slice(0, 10)}T12:00:00`));
}

function formatMonth(value: string) {
  return new Intl.DateTimeFormat("en-GB", { month: "short" })
    .format(new Date(`${value.slice(0, 7)}-15T12:00:00`));
}

export function toRegistrationPoints(buckets: TimeBucket[], range: CompanyRange) {
  const format = range === "last12Months" ? formatMonth : formatDay;
  return buckets.map((bucket) => ({ label: format(bucket.start), value: bucket.count }));
}

// Time left between two Tunisian local times. Reading both as UTC ignores the browser's zone.
export function getCountdown(startsAt: string, now: string) {
  const milliseconds = Date.parse(`${startsAt}Z`) - Date.parse(`${now}Z`);
  const minutes = Math.max(Math.floor(milliseconds / 60000), 0) || 0;

  return {
    days: String(Math.floor(minutes / 1440)),
    hours: String(Math.floor(minutes / 60) % 24).padStart(2, "0"),
    minutes: String(minutes % 60).padStart(2, "0"),
  };
}

export function toStateSegments(events: CompanyEvent[], display: StatusDisplay) {
  return EVENT_STATES.map(({ id, label, color }) => {
    const count = events.filter((event) => event.state === id).length;
    const percentage = events.length > 0 ? Math.round((count * 100) / events.length) : 0;

    return { id, label, color, value: count, displayValue: display === "PERCENTAGE" ? `${percentage}%` : String(count) };
  });
}

// Events come newest first, so the first ones are the most recent.
export function toAttendanceGroups(events: CompanyEvent[], limit = 5) {
  return events
    .filter((event) => event.attendanceRate !== null)
    .slice(0, limit)
    .map((event) => ({
      id: String(event.id),
      label: event.title,
      caption: `${event.attendanceRate}%`,
      values: [event.accepted, event.present] as [number, number],
    }));
}

// Events nobody registered for are left out of both rankings.
export function rankEvents(events: CompanyEvent[], order: RankingOrder, limit = 5) {
  const direction = order === "MOST" ? -1 : 1;

  return events
    .filter((event) => event.registrations > 0)
    .sort((a, b) => direction * (a.registrations - b.registrations) || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map((event) => ({ id: String(event.id), label: event.title, value: event.registrations }));
}

export function filterByState(events: CompanyEvent[], filter: StateFilter) {
  return filter === "ALL" ? events : events.filter((event) => event.state === filter);
}
