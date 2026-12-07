import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCompany } from "../features/admin/company/companyForm";
import {
  avatarLetter,
  countLabel,
  inactiveNote,
  initials,
  toGlanceStats,
  toRecentRows,
  toRoleBars,
  toStatusCounts,
} from "../features/admin/company/companyProfileData";
import type { CompanyProfileData } from "../features/admin/company/companyProfile.types";

const profile: CompanyProfileData = {
  name: "Acme Events", email: "contact@acme.test", canEdit: true,
  events: 5, registrations: 565, liveEvents: 1, teamMembers: 10, inactiveMembers: 1,
  team: { admins: 2, managers: 3, organizers: 5 },
  administrators: [],
  eventsByState: { LIVE: 1, UPCOMING: 1, FINISHED: 2, DRAFT: 1, CANCELLED: 0 },
  recentEvents: [{ id: 1, title: "Tech Summit", startsAt: "2026-12-07T09:00:00", state: "LIVE" }],
};

test("company profile: the avatar shows the first letter of the name in capitals", () => {
  assert.equal(avatarLetter("acme Events"), "A");
  assert.equal(avatarLetter("  zed"), "Z");
  assert.equal(avatarLetter("élan"), "É");
  assert.equal(avatarLetter("   "), "?");
  assert.equal(initials({ firstName: "sarra", lastName: "ben Ali" }), "SB");
});

test("company profile: the form accepts valid values, with spaces around them", () => {
  assert.deepEqual(validateCompany({ name: " Acme ", email: " contact@acme.test " }), {});
});

test("company profile: blank fields show an error", () => {
  assert.deepEqual(validateCompany({ name: "   ", email: "" }), {
    name: "Company name is required",
    email: "Contact email is required",
  });
});

test("company profile: badly formed or too long values show an error", () => {
  for (const email of ["acme", "a@b", "a b@acme.test", "a@@acme.test"]) {
    assert.deepEqual(validateCompany({ name: "Acme", email }), { email: "Enter a valid email address" }, email);
  }
  assert.deepEqual(validateCompany({ name: "a".repeat(256), email: "a@acme.test" }), {
    name: "Company name must be at most 255 characters",
  });
});

test("company profile: counts and the inactive note use the right plural", () => {
  assert.equal(countLabel(1, "event"), "1 event");
  assert.equal(countLabel(0, "team member"), "0 team members");
  assert.equal(inactiveNote(0), "");
  assert.equal(inactiveNote(1), "1 inactive account is not counted.");
  assert.equal(inactiveNote(2), "2 inactive accounts are not counted.");
});

test("company profile: figures are mapped to the blocks of the page", () => {
  assert.deepEqual(toGlanceStats(profile).map((stat) => [stat.label, stat.value]), [
    ["Events", 5], ["Registrations", 565], ["Team members", 10], ["Live now", 1],
  ]);
  assert.deepEqual(toRoleBars(profile.team).map((bar) => [bar.label, bar.value]), [
    ["Admin", 2], ["Manager", 3], ["Organiser", 5],
  ]);
  assert.deepEqual(toStatusCounts(profile.eventsByState).map((status) => `${status.label}: ${status.count}`), [
    "Live: 1", "Upcoming: 1", "Finished: 2", "Draft: 1", "Cancelled: 0",
  ]);
  assert.deepEqual(toRecentRows(profile.recentEvents), [
    { id: 1, title: "Tech Summit", date: "7 Dec 2026", status: "Live", color: "var(--color-primary)" },
  ]);
});
