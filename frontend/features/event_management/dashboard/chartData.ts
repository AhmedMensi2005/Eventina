import { registrationStatusLabels } from "@/features/event_management/participants/participantsData";
import type { DashboardKpis, DayCount } from "./dashboard.types";
import { formatDay } from "./formatDateTime";

// Prepares backend figures for the shared charts.
export function toRegistrationPoints(days: DayCount[]) {
  return days.map((day) => ({ label: formatDay(day.day), value: day.total }));
}

export function toStatusItems(kpis: DashboardKpis) {
  if (kpis.total === 0) return [];
  return [
    { id: "CONFIRMED", label: registrationStatusLabels.CONFIRMED, value: kpis.confirmed },
    { id: "PENDING", label: registrationStatusLabels.PENDING, value: kpis.pending },
    { id: "CANCELLED", label: registrationStatusLabels.CANCELLED, value: kpis.cancelled },
  ];
}
