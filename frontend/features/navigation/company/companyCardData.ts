import { avatarLetter } from "@/features/admin/company/companyProfileData";
import type { Event } from "@/types/event";

// Logic of the organization card: no React and no styling here.

export const TILE_TONES = 4;
export const BANNER_TONES = 3;

export type CompanyEventStats = { count: number; category: string | null };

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
  const url = logoUrl?.trim();
  return url && url !== failedUrl ? url : null;
}

export function eventsLabel(count: number) {
  if (count <= 0) return "Aucun événement";
  return count === 1 ? "1 événement" : `${count} événements`;
}

// Count and most frequent category (alphabetical order on a tie) of the public events of each company.
export function getCompanyEventStats(events: Event[]) {
  const byCompany = new Map<number, Map<string, number>>();
  const totals = new Map<number, number>();
  for (const event of events) {
    if (event.companyId == null) continue;
    totals.set(event.companyId, (totals.get(event.companyId) ?? 0) + 1);
    if (!event.categorie) continue;
    const categories = byCompany.get(event.companyId) ?? new Map<string, number>();
    categories.set(event.categorie, (categories.get(event.categorie) ?? 0) + 1);
    byCompany.set(event.companyId, categories);
  }

  const stats = new Map<number, CompanyEventStats>();
  for (const [companyId, count] of totals) {
    const ranked = [...(byCompany.get(companyId) ?? [])].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    stats.set(companyId, { count, category: ranked[0]?.[0] ?? null });
  }
  return stats;
}
