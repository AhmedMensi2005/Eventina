import { formatDate } from "../../admin/dashboard/companyDashboardData";
import type { UserProfileData } from "../../admin/profile/userProfile.types";
import type { MyRegistration } from "@/types/registration";
import type { StatusFilter } from "../registrations/registrationStatus";

// Prepares backend values for the blocks of the participant profile. No React and no styling here.

export function memberSince(profile: Pick<UserProfileData, "createdAt">) {
  return formatDate(profile.createdAt);
}

export function toAccountRows(profile: UserProfileData, registrationCount: number | null) {
  return [
    { label: "Role", value: "Participant" },
    { label: "Member since", value: memberSince(profile) },
    { label: "Registrations", value: registrationCount === null ? "-" : String(registrationCount) },
  ];
}

// Backend times are already Tunisian local time: format them without converting.
function dateOf(startsAt: string) {
  return new Date(`${startsAt.slice(0, 10)}T12:00:00`);
}

export function dayOf(startsAt: string) {
  return startsAt.slice(8, 10);
}

export function monthOf(startsAt: string) {
  return new Intl.DateTimeFormat("en-GB", { month: "short" }).format(dateOf(startsAt));
}

export function timeOf(startsAt: string) {
  const hours = Number(startsAt.slice(11, 13));
  const minutes = startsAt.slice(14, 16);
  return `${String(hours % 12 || 12).padStart(2, "0")}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

// Place, category and start time: only the parts the event really has.
export function registrationMeta(event: MyRegistration["event"]) {
  return [event.location, event.categorie, timeOf(event.startsAt)].filter(Boolean).join(" · ");
}

export function countLabel(count: number) {
  if (count === 0) return "No registrations";
  return count === 1 ? "1 registration" : `${count} registrations`;
}

export function emptyCopy(total: number, filter: StatusFilter) {
  return total === 0 || filter === "ALL"
    ? { title: "No registrations yet", hint: "Register for an event and it will show up here." }
    : { title: "No registrations with this status", hint: "Change the filter to see your other registrations." };
}
