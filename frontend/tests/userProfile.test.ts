import assert from "node:assert/strict";
import { test } from "node:test";
import { initials } from "../features/admin/company/companyProfileData";
import type { UserProfileData } from "../features/admin/profile/userProfile.types";
import {
  companyLabel,
  fullName,
  statusLabel,
  toAccountRows,
  toActivity,
  toPersonalRows,
  verificationLabel,
} from "../features/admin/profile/userProfileData";
import { trimProfile, validateProfile } from "../features/admin/profile/userProfileForm";

const profile: UserProfileData = {
  firstName: "Sarra", lastName: "Ben Ali", email: "sarra@acme.test", role: "MANAGER",
  companyName: "Acme Events", active: true, emailVerified: true,
  createdAt: "2026-11-15T23:30:00", events: 3,
};
const valid = { firstName: "Sarra", lastName: "Ben Ali", email: "sarra@acme.test" };

test("user profile: initials are the first letters of the first and last name", () => {
  assert.equal(initials(profile), "SB");
  assert.equal(initials({ firstName: " léa", lastName: "élise " }), "LÉ");
  assert.equal(fullName(profile), "Sarra Ben Ali");
});

test("user profile: an empty field asks to fill in every field", () => {
  assert.equal(validateProfile(valid), null);
  assert.deepEqual(validateProfile({ firstName: "  ", lastName: "", email: "sarra@acme.test" }), {
    message: "Please fill in every field.", fields: ["firstName", "lastName"],
  });
  assert.deepEqual(validateProfile({ ...valid, email: " " })?.fields, ["email"]);
});

test("user profile: a badly formed email is refused", () => {
  for (const email of ["sarra", "sarra@acme", "@acme.test", "sa rra@acme.test"]) {
    assert.deepEqual(validateProfile({ ...valid, email }), {
      message: "Enter a valid email address.", fields: ["email"],
    });
  }
});

test("user profile: names are limited to 100 characters, spaces around values removed", () => {
  assert.equal(validateProfile({ ...valid, firstName: ` ${"a".repeat(100)} ` }), null);
  assert.deepEqual(validateProfile({ ...valid, firstName: "a".repeat(101) })?.fields, ["firstName"]);
  assert.deepEqual(validateProfile({ ...valid, lastName: "a".repeat(101) })?.fields, ["lastName"]);
  assert.deepEqual(trimProfile({ firstName: " A ", lastName: " B ", email: " c@d.test " }), {
    firstName: "A", lastName: "B", email: "c@d.test",
  });
});

test("user profile: the cards show the stored values", () => {
  assert.deepEqual(toPersonalRows(profile).map((row) => row.value), ["Sarra", "Ben Ali", "sarra@acme.test"]);
  assert.deepEqual(toAccountRows(profile), [
    { label: "Role", value: "Manager" },
    { label: "Company", value: "Acme Events" },
    { label: "Member since", value: "15 Nov 2026" },
    { label: "Status", value: "Active" },
  ]);
});

test("user profile: missing company, inactive account and unverified email are said plainly", () => {
  const other = { ...profile, companyName: null, active: false, emailVerified: false };
  assert.equal(companyLabel(other), "No company");
  assert.equal(statusLabel(other), "Inactive");
  assert.equal(verificationLabel(other), "Email not verified");
  assert.equal(verificationLabel(profile), "Email verified");
});

test("user profile: the activity card depends on the role", () => {
  assert.deepEqual(toActivity({ ...profile, role: "ADMIN", events: 8 }), {
    count: 8, title: "Events of the company", hint: "All events organised by your company",
  });
  for (const role of ["MANAGER", "ORGANIZER"] as const) {
    assert.deepEqual(toActivity({ ...profile, role }), {
      count: 3, title: "Events you manage", hint: "Events assigned to you",
    });
  }
});
