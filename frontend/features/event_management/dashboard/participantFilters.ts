import type { DashboardParticipant, EventPhase } from "./dashboard.types";

export type PresenceFilter = "ALL" | "PRESENT" | "NOT_PRESENT";

export type Presence = "Present" | "Not arrived" | "Absent" | "—";

// Only accepted registrations can be present. The phase comes from the backend.
export function getPresence(participant: DashboardParticipant, phase: EventPhase): Presence {
  if (phase === "CANCELLED" || participant.status !== "CONFIRMED") return "—";
  if (participant.checkedInAt) return "Present";
  if (phase === "IN_PROGRESS") return "Not arrived";
  if (phase === "ENDED") return "Absent";
  return "—";
}

export function filterParticipants(participants: DashboardParticipant[], search: string, filter: PresenceFilter) {
  const query = search.trim().toLowerCase();

  return participants.filter((participant) => {
    const text = `${participant.firstName} ${participant.lastName} ${participant.email}`.toLowerCase();
    if (!text.includes(query)) return false;
    if (filter === "ALL") return true;
    if (participant.status !== "CONFIRMED") return false;
    return filter === "PRESENT" ? Boolean(participant.checkedInAt) : !participant.checkedInAt;
  });
}
