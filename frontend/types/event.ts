
export type EventStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "CANCELLED";

export type EventPrivacy =
  | "PUBLIC"
  | "PRIVATE";

export interface Event {
  id: number;
  title: string;
  description: string;
  objectives: string | null;
  categorie: string;
  location: string;
  imageUrl: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  status: EventStatus;
  privacy: EventPrivacy;
}
