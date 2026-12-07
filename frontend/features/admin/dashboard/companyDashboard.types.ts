import type { TimeBucket } from "@/features/event_management/dashboard/dashboard.types";

// Shape of GET /api/company/dashboard. Times are Tunisian local time.
export type EventState = "LIVE" | "UPCOMING" | "FINISHED" | "DRAFT" | "CANCELLED";

export type NextEvent = { title: string; startsAt: string; accepted: number; capacity: number };

export type CompanyKpis = {
  events: number;
  liveEvents: number;
  upcomingEvents: number;
  registrations: number;
  attendanceRate: number | null;
  fillRate: number;
  teamMembers: number;
  membersAddedThisMonth: number;
};

export type CompanyRegistrationsOverTime = {
  last7Days: TimeBucket[];
  last30Days: TimeBucket[];
  last12Months: TimeBucket[];
};

export type CompanyRange = keyof CompanyRegistrationsOverTime;

export type CategoryCount = { name: string; count: number };

export type TeamRoles = { admins: number; managers: number; organizers: number };

// "registrations" counts every request, "accepted" the confirmed ones.
export type CompanyEvent = {
  id: number;
  title: string;
  startsAt: string;
  state: EventState;
  registrations: number;
  accepted: number;
  capacity: number;
  present: number;
  attendanceRate: number | null;
};

export type CompanyDashboardData = {
  companyName: string;
  generatedAt: string;
  nextEvent: NextEvent | null;
  kpis: CompanyKpis;
  registrationsOverTime: CompanyRegistrationsOverTime;
  registrationsByWeekday: number[];
  categories: CategoryCount[];
  team: TeamRoles;
  events: CompanyEvent[];
};
