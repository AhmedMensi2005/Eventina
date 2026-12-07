import { EMAIL } from "../company/companyForm";
import type { ProfileDetails } from "./userProfile.types";

// Same limits as the backend.
const MAX_NAME = 100;
const MAX_EMAIL = 255;

export type ProfileFormError = { message: string; fields: (keyof ProfileDetails)[] };

export function trimProfile({ firstName, lastName, email }: ProfileDetails): ProfileDetails {
  return { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() };
}

// The form shows one message at a time; null means the values can be sent.
export function validateProfile(details: ProfileDetails): ProfileFormError | null {
  const values = trimProfile(details);

  const empty = (["firstName", "lastName", "email"] as const).filter((field) => !values[field]);
  if (empty.length > 0) return { message: "Please fill in every field.", fields: empty };

  if (values.firstName.length > MAX_NAME) {
    return { message: "First name must be at most 100 characters.", fields: ["firstName"] };
  }
  if (values.lastName.length > MAX_NAME) {
    return { message: "Last name must be at most 100 characters.", fields: ["lastName"] };
  }
  if (values.email.length > MAX_EMAIL || !EMAIL.test(values.email)) {
    return { message: "Enter a valid email address.", fields: ["email"] };
  }
  return null;
}
