import type { DashboardSession } from "./dashboard.types";

export const SESSION_ROWS = 5;

export type SessionOrder = "LONGEST" | "SHORTEST";

export type DayFilter = "ALL" | number;

export function getDayNumbers(eventDayCount: number) {
  return Array.from({ length: eventDayCount }, (_, index) => index + 1);
}

// The event can be shortened while the page is open: fall back to the whole event.
export function resolveDay(day: DayFilter, eventDayCount: number): DayFilter {
  return day === "ALL" || day <= eventDayCount ? day : "ALL";
}

// Sessions of the chosen day, by duration. Equal durations keep the schedule order.
export function selectSessions(sessions: DashboardSession[], order: SessionOrder, day: DayFilter) {
  const direction = order === "LONGEST" ? -1 : 1;

  return sessions
    .filter((session) => day === "ALL" || session.day === day)
    .sort((a, b) => direction * (a.durationMinutes - b.durationMinutes))
    .slice(0, SESSION_ROWS);
}
