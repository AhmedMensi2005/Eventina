import { formatDate } from "../dashboard/companyDashboardData";
import type { TeamRoles } from "../dashboard/companyDashboard.types";
import { EVENT_STATES } from "../dashboard/eventStates";
import type { Administrator, CompanyProfileData, RecentEvent } from "./companyProfile.types";

// Prepares backend figures for the blocks of the company page.
export function avatarLetter(companyName: string) {
  // Array.from keeps characters made of two code units in one piece.
  return (Array.from(companyName.trim())[0] ?? "?").toUpperCase();
}

export function initials(person: Pick<Administrator, "firstName" | "lastName">) {
  return `${avatarLetter(person.firstName)}${avatarLetter(person.lastName)}`;
}

export function countLabel(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function inactiveNote(count: number) {
  if (count === 0) return "";
  return count === 1 ? "1 inactive account is not counted." : `${count} inactive accounts are not counted.`;
}

export function toGlanceStats(profile: CompanyProfileData) {
  return [
    { label: "Events", value: profile.events },
    { label: "Registrations", value: profile.registrations },
    { label: "Team members", value: profile.teamMembers },
    { label: "Live now", value: profile.liveEvents },
  ];
}

export function toRoleBars(team: TeamRoles) {
  return [
    { id: "admins", label: "Admin", value: team.admins },
    { id: "managers", label: "Manager", value: team.managers },
    { id: "organizers", label: "Organiser", value: team.organizers },
  ];
}

export function toStatusCounts(counts: CompanyProfileData["eventsByState"]) {
  return EVENT_STATES.map((state) => ({ ...state, count: counts[state.id] ?? 0 }));
}

export function toRecentRows(events: RecentEvent[]) {
  return events.map((event) => {
    const state = EVENT_STATES.find((item) => item.id === event.state)!;
    return { id: event.id, title: event.title, date: formatDate(event.startsAt), status: state.label, color: state.color };
  });
}
