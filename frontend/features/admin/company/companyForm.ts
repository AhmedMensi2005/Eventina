import type { CompanyDetails } from "./companyProfile.types";

// Same rules and messages as the backend.
const MAX_LENGTH = 255;
export const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type CompanyFormErrors = Partial<CompanyDetails>;

const MAX_LOGO_LENGTH = 2048;
const LOGO_URL = /^https?:\/\/\S+$/i;

export function trimDetails({ name, email, logoUrl }: CompanyDetails): CompanyDetails {
  return { name: name.trim(), email: email.trim(), logoUrl: (logoUrl ?? "").trim() };
}

// Returns one message per invalid field; an empty object means the values can be sent.
export function validateCompany(details: CompanyDetails): CompanyFormErrors {
  const { name, email, logoUrl = "" } = trimDetails(details);
  const errors: CompanyFormErrors = {};

  if (!name) errors.name = "Company name is required";
  else if (name.length > MAX_LENGTH) errors.name = "Company name must be at most 255 characters";

  if (!email) errors.email = "Contact email is required";
  else if (email.length > MAX_LENGTH) errors.email = "Contact email must be at most 255 characters";
  else if (!EMAIL.test(email)) errors.email = "Enter a valid email address";

  // The logo is optional.
  if (logoUrl.length > MAX_LOGO_LENGTH) errors.logoUrl = "L’adresse du logo doit contenir au plus 2048 caractères";
  else if (logoUrl && !LOGO_URL.test(logoUrl)) errors.logoUrl = "L’adresse du logo doit commencer par http:// ou https://";

  return errors;
}
