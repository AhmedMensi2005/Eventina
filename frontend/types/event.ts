
export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type EventPrivacy = "PUBLIC" | "PRIVATE";

export interface EventObjective {
  id?: number;
  title: string;
  description: string;
  position?: number;
}

export interface Event {
  id: number;
  companyId?: number | null;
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
