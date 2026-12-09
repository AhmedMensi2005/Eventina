import type { CompanyCategory } from "./companyCategories";
import type { EventState, TeamRoles } from "../dashboard/companyDashboard.types";

// Shape of GET and PUT /api/company/profile. Times are Tunisian local time.
export type Administrator = { id: number; firstName: string; lastName: string; email: string };

export type RecentEvent = { id: number; title: string; startsAt: string; state: EventState };

export type CompanyProfileData = {
  name: string;
  email: string | null;
  logoUrl?: string | null;
  category?: CompanyCategory | null;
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

// An empty logoUrl means "no logo": the backend stores it as null.
// An empty category means "not set": the backend stores it as null.
export type CompanyDetails = { name: string; email: string; logoUrl?: string; category?: string };
