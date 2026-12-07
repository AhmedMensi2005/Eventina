// Shape of GET /api/users/me/profile. createdAt is a local time without a zone.
export type StaffRole = "ADMIN" | "MANAGER" | "ORGANIZER";

export type UserProfileData = {
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
  companyName: string | null;
  active: boolean;
  emailVerified: boolean;
  createdAt: string;
  events: number;
};

export type ProfileDetails = { firstName: string; lastName: string; email: string };
