import type { EventState } from "./companyDashboard.types";

// Order, wording and colour of the five states, shared by the donut and the table.
export const EVENT_STATES: { id: EventState; label: string; color: string }[] = [
  { id: "LIVE", label: "Live", color: "var(--color-primary)" },
  { id: "UPCOMING", label: "Upcoming", color: "var(--color-highlight)" },
  { id: "FINISHED", label: "Finished", color: "var(--color-accent)" },
  { id: "DRAFT", label: "Draft", color: "var(--color-muted)" },
  { id: "CANCELLED", label: "Cancelled", color: "var(--color-border)" },
];
