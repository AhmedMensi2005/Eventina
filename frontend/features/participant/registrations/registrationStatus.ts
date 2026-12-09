import type { MyRegistration, RegistrationStatus } from "@/types/registration";

// Logic shared by the profile page and the event page: no React and no styling here.

export type StatusLabel = "Accepted" | "Pending" | "Rejected";
export type StatusFilter = "ALL" | StatusLabel;

export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "Accepted", label: "Accepted" },
  { value: "Pending", label: "Pending" },
  { value: "Rejected", label: "Rejected" },
];

const LABELS: Record<RegistrationStatus, StatusLabel> = {
  CONFIRMED: "Accepted",
  PENDING: "Pending",
  CANCELLED: "Rejected",
};

export function statusLabel(status: RegistrationStatus): StatusLabel {
  return LABELS[status];
}

export function filterByStatus(registrations: MyRegistration[], filter: StatusFilter) {
  return filter === "ALL" ? registrations : registrations.filter((item) => statusLabel(item.status) === filter);
}

// What the person sees of their registration on one event page.
export type EventRegistrationState =
  | { kind: "guest" }
  | { kind: "staff" }
  | { kind: "loading" }
  | { kind: "none" }
  | { kind: "pending" }
  | { kind: "accepted"; ticketAccessToken: string | null }
  | { kind: "rejected" };

export function registrationStateFor(registrations: MyRegistration[], eventId: number): EventRegistrationState {
  const found = registrations.find((item) => item.event.id === eventId);
  if (!found) return { kind: "none" };
  if (found.status === "CONFIRMED") return { kind: "accepted", ticketAccessToken: found.ticketAccessToken };
  return { kind: found.status === "PENDING" ? "pending" : "rejected" };
}
