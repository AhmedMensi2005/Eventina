import type { Event } from "@/types/event";
import type { EventRegistrationState } from "@/features/participant/registrations/registrationStatus";

// Prepares event values for the event page. No React and no styling here.
// Backend times are already Tunisian local time: format them without converting.

const DAY = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const SHORT_DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function dayOf(value: string, format: Intl.DateTimeFormat) {
  return format.format(new Date(`${value.slice(0, 10)}T12:00:00`));
}

export function clockOf(value: string) {
  const hours = Number(value.slice(11, 13));
  return `${String(hours % 12 || 12).padStart(2, "0")}:${value.slice(14, 16)} ${hours < 12 ? "AM" : "PM"}`;
}

export function eventDate(event: Pick<Event, "startsAt" | "endsAt">) {
  if (!event.startsAt) return "Date to be confirmed";
  const sameDay = !event.endsAt || event.startsAt.slice(0, 10) === event.endsAt.slice(0, 10);
  return sameDay
    ? dayOf(event.startsAt, DAY)
    : `${dayOf(event.startsAt, SHORT_DAY)} – ${dayOf(event.endsAt, SHORT_DAY)}`;
}

export function eventTime(event: Pick<Event, "startsAt" | "endsAt">) {
  if (!event.startsAt) return "";
  return event.endsAt ? `${clockOf(event.startsAt)} – ${clockOf(event.endsAt)}` : clockOf(event.startsAt);
}

export type RegistrationCopy = { title: string; text: string };

export function registrationCopy(state: EventRegistrationState): RegistrationCopy {
  switch (state.kind) {
    case "guest":
      return { title: "Login required", text: "Log in to request your spot at this event." };
    case "staff":
      return { title: "Staff account", text: "Accounts of the organizing team cannot register for events." };
    case "loading":
      return { title: "Checking…", text: "Looking for your registration." };
    case "none":
      return { title: "Not registered yet", text: "Fill in the form to send your request to the organizer." };
    case "pending":
      return {
        title: "Pending",
        text: "Your request has been sent. You will receive an email as soon as the organizer has reviewed it.",
      };
    case "accepted":
      return { title: "Registration accepted", text: "Your spot is confirmed. Show your ticket at the entrance." };
    case "rejected":
      return { title: "Not accepted", text: "The organizer could not accept your request for this event." };
  }
}

// The card of the Registration tab once a request exists.
export function registrationDone(state: EventRegistrationState): RegistrationCopy | null {
  switch (state.kind) {
    case "pending":
      return { title: "Request sent", text: "The organizer is reviewing your request. You will be notified by email." };
    case "accepted":
      return {
        title: "You are registered for this event",
        text: "Your spot is confirmed. Find your ticket in the right-hand column.",
      };
    case "rejected":
      return registrationCopy(state);
    default:
      return null;
  }
}

export function ticketHref(state: EventRegistrationState) {
  return state.kind === "accepted" && state.ticketAccessToken
    ? `/ticket/${encodeURIComponent(state.ticketAccessToken)}`
    : null;
}
