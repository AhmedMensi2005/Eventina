
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type EventPrivacy = "PUBLIC" | "PRIVATE";

export interface EventObjective {
  id?: number;
  title: string;
  description: string;
  position?: number;
}

/**
 * Categories are stored with their original label (mostly French) so existing
 * events keep matching. This map only controls how they are displayed.
 */
export const EVENT_CATEGORY_LABELS: Record<string, string> = {
  Technologie: "Technology",
  Formation: "Training",
  Business: "Business",
  Culture: "Culture",
  Sport: "Sport",
  Autre: "Other",
  Arts: "Arts",
  Design: "Design",
  "Bien-être": "Wellness",
  Entrepreneuriat: "Entrepreneurship",
  Technology: "Technology",
};

export function formatEventCategory(
  category: string | null | undefined
): string {
  if (!category) return "Other";
  return EVENT_CATEGORY_LABELS[category] ?? category;
}

export interface Event {
  id: number;
  companyId?: number | null;
  companyName?: string | null;
  title: string;
  description: string;
  whyMeet: string | null;
  objectives: EventObjective[];
  categorie: string;
  location: string;
  imageUrl: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  status: EventStatus;
  privacy: EventPrivacy;
}
