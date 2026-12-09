import type { CompanyCategory } from "./companyCategories";
import type { EventState, TeamRoles } from "../dashboard/companyDashboard.types";

// Shape of GET and PUT /api/company/profile. Times are Tunisian local time.
export type Administrator = { id: number; firstName: string; lastName: string; email: string };

export type RecentEvent = { id: number; title: string; startsAt: string; state: EventState };

export type CompanyProfileData = {
  name: string;
  email: string | null;
  // Uploaded logo ("/api/images/...") or an older http(s) address; empty when there is none.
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

// An empty category means "not set": the backend stores it as null.
// The logo is changed with its own upload, not with this form.
export type CompanyDetails = { name: string; email: string; category?: string };
