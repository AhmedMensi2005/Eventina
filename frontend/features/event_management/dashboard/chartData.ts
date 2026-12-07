import type { DashboardSession, RegistrationRange, RegistrationsByStatus, TimeBucket } from "./dashboard.types";
import { formatDay, formatHour } from "./formatDateTime";

export type StatusDisplay = "PERCENTAGE" | "NUMBERS";

// Prepares backend figures for the shared charts.
export function toSessionBars(sessions: DashboardSession[]) {
  return sessions.map((session) => ({
    id: String(session.id),
    label: session.title,
    value: session.durationMinutes,
  }));
}

export function toStatusSegments(byStatus: RegistrationsByStatus, display: StatusDisplay) {
  const statuses = [
    { id: "accepted", label: "Accepted", color: "var(--color-primary)", share: byStatus.accepted },
    { id: "pending", label: "Pending", color: "var(--color-accent)", share: byStatus.pending },
    { id: "refused", label: "Refused / cancelled", color: "var(--color-highlight)", share: byStatus.refused },
  ];

  return statuses.map(({ id, label, color, share }) => ({
    id,
    label,
    color,
    value: share.count,
    displayValue: display === "PERCENTAGE" ? `${share.percentage}%` : String(share.count),
  }));
}

// Hours for the last day (the current one reads "Now"), dates for the longer ranges.
export function toRegistrationPoints(buckets: TimeBucket[], range: RegistrationRange) {
  return buckets.map((bucket, index) => {
    let label = formatDay(bucket.start);
    if (range === "lastDay") label = index === buckets.length - 1 ? "Now" : formatHour(bucket.start);
    return { label, value: bucket.count };
  });
}
