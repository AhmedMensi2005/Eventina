import { formatDate } from "../dashboard/companyDashboardData";
import type { ProfileRole, UserProfileData } from "./userProfile.types";

// Prepares backend values for the blocks of the profile page.
const ROLE_LABELS: Record<ProfileRole, string> = {
  ADMIN: "Admin", MANAGER: "Manager", ORGANIZER: "Organizer", PARTICIPANT: "Participant",
};

export function fullName({ firstName, lastName }: Pick<UserProfileData, "firstName" | "lastName">) {
  return `${firstName} ${lastName}`.trim();
}

export function companyLabel(profile: UserProfileData) {
  return profile.companyName ?? "No company";
}

export function statusLabel(profile: UserProfileData) {
  return profile.active ? "Active" : "Inactive";
}

export function roleLabel(profile: UserProfileData) {
  return ROLE_LABELS[profile.role];
}

export function verificationLabel(profile: UserProfileData) {
  return profile.emailVerified ? "Email verified" : "Email not verified";
}

export function toPersonalRows(profile: UserProfileData) {
  return [
    { label: "First name", value: profile.firstName },
    { label: "Last name", value: profile.lastName },
    { label: "Email", value: profile.email },
  ];
}

export function toAccountRows(profile: UserProfileData) {
  return [
    { label: "Role", value: roleLabel(profile) },
    { label: "Company", value: companyLabel(profile) },
    { label: "Member since", value: formatDate(profile.createdAt) },
    { label: "Status", value: statusLabel(profile) },
  ];
}

export function toActivity({ role, events }: UserProfileData) {
  return role === "ADMIN"
    ? { count: events, title: "Events of the company", hint: "All events organised by your company" }
    : { count: events, title: "Events you manage", hint: "Events assigned to you" };
}
