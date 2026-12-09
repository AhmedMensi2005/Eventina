import { avatarLetter } from "@/features/admin/company/companyProfileData";
import { pictureToShow } from "@/features/images/imageUrl";
import type { PublicCompany } from "@/services/company-directory.service";
import type { Event } from "@/types/event";

// Logic of the organization card: no React and no styling here.

export const TILE_TONES = 4;
export const BANNER_TONES = 3;

export type CompanyEventStats = { count: number };

// Stable number for a company, so its colours never change between visits.
function hashOf(id: number, name: string) {
  // FNV-1a, then a final mix so that the last bits depend on the whole text.
  let hash = 2166136261;
  for (const char of `${id}:${name.trim().toLowerCase()}`) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function companyInitial(name: string) {
  return avatarLetter(name);
}

// Index of the colour of the default tile: primary, highlight, accent or surface-alt.
export function tileTone(id: number, name: string) {
  return hashOf(id, name) % TILE_TONES;
}

export function bannerTone(id: number, name: string) {
  return (hashOf(id, name) >>> 3) % BANNER_TONES;
}

// The logo to display, or null when the initial must be shown instead.
// failedUrl is the address that could not be loaded.
export function logoToShow(logoUrl: string | null | undefined, failedUrl: string | null) {
  return pictureToShow(logoUrl, failedUrl);
}

export function eventsLabel(count: number) {
  if (count <= 0) return "Aucun événement";
  return count === 1 ? "1 événement" : `${count} événements`;
}

// Number of public events of each company.
export function getCompanyEventStats(events: Event[]) {
  const stats = new Map<number, CompanyEventStats>();
  for (const event of events) {
    if (event.companyId == null) continue;
    stats.set(event.companyId, { count: (stats.get(event.companyId)?.count ?? 0) + 1 });
  }
  return stats;
}

// Companies whose name contains the (lower case) query and that have the chosen category.
// An empty query or category means no filter; a company without category only matches "all".
export function filterCompanies<T extends Pick<PublicCompany, "name" | "category">>(companies: T[], query: string, category: string) {
  return companies.filter((company) =>
    company.name.toLowerCase().includes(query) && (!category || company.category === category));
}
