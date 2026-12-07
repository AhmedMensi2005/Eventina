import type { RegistrationStatus } from "@/features/event_management/participants/participantsData";

// Shape of GET /api/events/{eventId}/dashboard. Times are Tunisian local time.
export type EventPhase = "NOT_STARTED" | "IN_PROGRESS" | "ENDED" | "CANCELLED";

export type DashboardKpis = {
  capacity: number;
  total: number;
  confirmed: number;
  remainingSeats: number;
  fillRate: number;
  present: number;
  absent: number;
  attendanceRate: number;
  sessionsCount: number;
};

// "day" is 1 for the first day of the event.
export type DashboardSession = {
  id: number;
  title: string;
  day: number;
  durationMinutes: number;
};

export type StatusShare = { count: number; percentage: number };

export type RegistrationsByStatus = {
  accepted: StatusShare;
  pending: StatusShare;
  refused: StatusShare;
};

export type TimeBucket = { start: string; count: number };

export type RegistrationsOverTime = {
  lastDay: TimeBucket[];
  last7Days: TimeBucket[];
  lastMonth: TimeBucket[];
};

export type RegistrationRange = keyof RegistrationsOverTime;

export type DashboardParticipant = {
  registrationId: number;
  firstName: string;
  lastName: string;
  email: string;
  status: RegistrationStatus;
  registeredAt: string;
  checkedInAt: string | null;
};

export type EventDashboardData = {
  eventId: number;
  phase: EventPhase;
  generatedAt: string;
  kpis: DashboardKpis;
  eventDayCount: number;
  sessions: DashboardSession[];
  registrationsByStatus: RegistrationsByStatus;
  registrationsOverTime: RegistrationsOverTime;
  participants: DashboardParticipant[];
};
