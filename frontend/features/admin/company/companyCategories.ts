// Categories a company can have. Values are the ones of the backend enum.
export const COMPANY_CATEGORIES = [
  { value: "STARTUP", label: "Startup" },
  { value: "CLUB", label: "Club" },
  { value: "ENTREPRISE", label: "Entreprise" },
  { value: "ASSOCIATION", label: "Association" },
] as const;

export type CompanyCategory = (typeof COMPANY_CATEGORIES)[number]["value"];

// Label of a category, or null when the company has none (or an unknown value).
export function categoryLabel(category: string | null | undefined) {
  return COMPANY_CATEGORIES.find((item) => item.value === category)?.label ?? null;
}

export function isCompanyCategory(value: string): value is CompanyCategory {
  return COMPANY_CATEGORIES.some((item) => item.value === value);
}
