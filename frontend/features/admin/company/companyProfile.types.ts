import type { EventState, TeamRoles } from "../dashboard/companyDashboard.types";

// Shape of GET and PUT /api/company/profile. Times are Tunisian local time.
export type Administrator = { id: number; firstName: string; lastName: string; email: string };

export type RecentEvent = { id: number; title: string; startsAt: string; state: EventState };

export type CompanyProfileData = {
  name: string;
  email: string | null;
  canEdit: boolean;
  events: number;
  registrations: number;
  liveEvents: number;
  teamMembers: number;
  inactiveMembers: number;
  team: TeamRoles;
  administrators: Administrator[];
  eventsByState: Record<EventState, number>;
  recentEvents: RecentEvent[];
};

export type CompanyDetails = { name: string; email: string };
