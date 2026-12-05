import type { RegistrationStatus } from "@/features/event_management/participants/participantsData";

// Shape of GET /api/events/{eventId}/dashboard. Times are Tunisian local time.
export type EventPhase = "NOT_STARTED" | "IN_PROGRESS" | "ENDED" | "CANCELLED";

export type SessionState = "PAST" | "CURRENT" | "UPCOMING";

export type DashboardKpis = {
  capacity: number;
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  remainingSeats: number;
  fillRate: number;
  present: number;
  absent: number;
  attendanceRate: number;
};

export type DayCount = { day: string; count: number; total: number };

export type DashboardParticipant = {
  registrationId: number;
  firstName: string;
  lastName: string;
  email: string;
  status: RegistrationStatus;
  registeredAt: string;
  checkedInAt: string | null;
};

export type DashboardSession = {
  id: number;
  title: string;
  startsAt: string;
  endsAt: string;
  state: SessionState;
};

export type EventDashboardData = {
  eventId: number;
  phase: EventPhase;
  generatedAt: string;
  kpis: DashboardKpis;
  registrationsByDay: DayCount[];
  participants: DashboardParticipant[];
  sessions: DashboardSession[];
};
