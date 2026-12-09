import assert from "node:assert/strict";
import { test } from "node:test";
import type { InternalAxiosRequestConfig } from "axios";
import api from "../services/api";
import { getMyRegistrations } from "../services/myRegistrations.service";
import { planningService } from "../services/planning.service";
import {
  countLabel, dayOf, emptyCopy, memberSince, monthOf, registrationMeta, timeOf, toAccountRows,
} from "../features/participant/profile/participantProfileData";
import {
  filterByStatus, registrationStateFor, statusLabel,
} from "../features/participant/registrations/registrationStatus";
import { chipInitials, chipName, profileHref } from "../features/navigation/session/accountChipData";
import { clockOf, eventDate, eventTime, registrationCopy, registrationDone, ticketHref } from "../features/navigation/events/eventPresentation";
import { groupByDay } from "../features/navigation/planning/scheduleDays";
import type { UserProfileData } from "../features/admin/profile/userProfile.types";
import type { MyRegistration } from "../types/registration";

const event = { id: 1, title: "Tunis Tech Summit", categorie: "Conference", location: "Tunis", startsAt: "2026-12-14T09:00:00" };
const make = (id: number, eventId: number, status: MyRegistration["status"], token: string | null = null): MyRegistration => ({
  id, status, registeredAt: "2026-12-01T10:00:00", event: { ...event, id: eventId }, ticketAccessToken: token,
});
const list = [make(1, 10, "CONFIRMED", "tok"), make(2, 11, "PENDING"), make(3, 12, "CANCELLED"), make(4, 13, "CONFIRMED")];
const profile: UserProfileData = {
  firstName: "Yassine", lastName: "Trabelsi", email: "y@example.test", role: "PARTICIPANT",
  companyName: null, active: true, emailVerified: true, createdAt: "2026-12-03T08:00:00", events: 0,
};

test("statuses are shown as Accepted, Pending and Rejected", () => {
  assert.equal(statusLabel("CONFIRMED"), "Accepted");
  assert.equal(statusLabel("PENDING"), "Pending");
  assert.equal(statusLabel("CANCELLED"), "Rejected");
});

test("the status filter keeps only the chosen status", () => {
  assert.equal(filterByStatus(list, "ALL").length, 4);
  assert.deepEqual(filterByStatus(list, "Accepted").map((item) => item.id), [1, 4]);
  assert.deepEqual(filterByStatus(list, "Pending").map((item) => item.id), [2]);
  assert.deepEqual(filterByStatus(list, "Rejected").map((item) => item.id), [3]);
});

test("the registration state of an event comes from the person's own list", () => {
  assert.deepEqual(registrationStateFor(list, 99), { kind: "none" });
  assert.deepEqual(registrationStateFor(list, 11), { kind: "pending" });
  assert.deepEqual(registrationStateFor(list, 12), { kind: "rejected" });
  assert.deepEqual(registrationStateFor(list, 10), { kind: "accepted", ticketAccessToken: "tok" });
  assert.deepEqual(registrationStateFor(list, 13), { kind: "accepted", ticketAccessToken: null });
});

test("the ticket button needs an accepted registration with a ticket", () => {
  assert.equal(ticketHref({ kind: "accepted", ticketAccessToken: "a b/c" }), "/ticket/a%20b%2Fc");
  assert.equal(ticketHref({ kind: "accepted", ticketAccessToken: null }), null);
  assert.equal(ticketHref({ kind: "pending" }), null);
  assert.equal(ticketHref({ kind: "guest" }), null);
});

test("the registration card says what each state means", () => {
  assert.equal(registrationCopy({ kind: "guest" }).title, "Login required");
  assert.equal(registrationCopy({ kind: "none" }).title, "Not registered yet");
  assert.equal(registrationCopy({ kind: "pending" }).title, "Pending");
  assert.equal(registrationCopy({ kind: "accepted", ticketAccessToken: null }).title, "Registration accepted");
  assert.equal(registrationCopy({ kind: "rejected" }).title, "Not accepted");
  assert.equal(registrationDone({ kind: "none" }), null);
  assert.equal(registrationDone({ kind: "pending" })?.title, "Request sent");
  assert.equal(registrationDone({ kind: "accepted", ticketAccessToken: null })?.title, "You are registered for this event");
});

test("profile blocks show the date, place and time without a time zone shift", () => {
  assert.equal(dayOf(event.startsAt), "14");
  assert.equal(monthOf(event.startsAt), "Dec");
  assert.equal(timeOf("2026-12-14T09:00:00"), "09:00 AM");
  assert.equal(timeOf("2026-12-14T00:05:00"), "12:05 AM");
  assert.equal(timeOf("2026-12-14T17:30:00"), "05:30 PM");
  assert.equal(registrationMeta(event), "Tunis · Conference · 09:00 AM");
  assert.equal(registrationMeta({ ...event, location: "" }), "Conference · 09:00 AM");
  assert.equal(memberSince(profile), "3 Dec 2026");
});

test("the account card lists the role, the member date and the number of registrations", () => {
  assert.deepEqual(toAccountRows(profile, 4), [
    { label: "Role", value: "Participant" },
    { label: "Member since", value: "3 Dec 2026" },
    { label: "Registrations", value: "4" },
  ]);
  assert.equal(toAccountRows(profile, null)[2].value, "-");
});

test("counts and empty states use the wording of the design", () => {
  assert.equal(countLabel(0), "No registrations");
  assert.equal(countLabel(1), "1 registration");
  assert.equal(countLabel(3), "3 registrations");
  assert.equal(emptyCopy(0, "ALL").title, "No registrations yet");
  assert.equal(emptyCopy(0, "Pending").title, "No registrations yet");
  assert.equal(emptyCopy(4, "Rejected").title, "No registrations with this status");
});

test("the navbar chip opens the right profile for each role", () => {
  assert.equal(profileHref("PARTICIPANT"), "/profile");
  for (const role of ["ADMIN", "MANAGER", "ORGANIZER"] as const) assert.equal(profileHref(role), "/admin/profile");
  assert.equal(chipInitials({ firstName: " yassine", lastName: "trabelsi " }), "YT");
  assert.equal(chipInitials({ firstName: "", lastName: "" }), "?");
  assert.equal(chipName({ firstName: "Yassine", lastName: "Trabelsi" }), "Yassine Trabelsi");
});

test("the event header formats the date and time as in the design", () => {
  assert.equal(eventDate({ startsAt: "2026-12-14T09:00:00", endsAt: "2026-12-14T17:30:00" }), "Monday, December 14, 2026");
  assert.equal(eventTime({ startsAt: "2026-12-14T09:00:00", endsAt: "2026-12-14T17:30:00" }), "09:00 AM – 05:30 PM");
  assert.equal(eventDate({ startsAt: "2026-12-14T09:00:00", endsAt: "2026-12-16T17:00:00" }), "Dec 14, 2026 – Dec 16, 2026");
  assert.equal(clockOf("2026-12-14T13:05:00"), "01:05 PM");
});

test("the schedule is grouped by day in time order", () => {
  const item = (id: number, startsAt: string) => ({ id, title: `T${id}`, description: null, startsAt, endsAt: startsAt });
  const days = groupByDay([item(3, "2026-12-15T09:00:00"), item(2, "2026-12-14T14:00:00"), item(1, "2026-12-14T09:00:00")]);
  assert.deepEqual(days.map((day) => [day.day, day.items.map((entry) => entry.id)]), [
    ["2026-12-14", [1, 2]],
    ["2026-12-15", [3]],
  ]);
  assert.equal(days[0].label, "Monday, December 14, 2026");
});

test("the services call the participant endpoints", async () => {
  const originalAdapter = api.defaults.adapter;
  const urls: string[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    urls.push(`${config.method} ${config.url}`);
    return { data: [], status: 200, statusText: "OK", headers: {}, config };
  };
  try {
    assert.deepEqual(await getMyRegistrations(), []);
    assert.deepEqual(await planningService.getPublicSchedule(7), []);
  } finally {
    api.defaults.adapter = originalAdapter;
  }
  assert.deepEqual(urls, ["get /api/registrations/me", "get /api/events/available/7/schedule"]);
});
