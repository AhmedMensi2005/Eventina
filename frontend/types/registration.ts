// Shape of GET /api/registrations/me: the signed-in participant's own registrations.
export type RegistrationStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

export interface MyRegistration {
  id: number;
  status: RegistrationStatus;
  registeredAt: string;
  event: {
    id: number;
    title: string;
    categorie: string;
    location: string;
    startsAt: string;
  };
  // Only for a confirmed registration that has a ticket.
  ticketAccessToken: string | null;
}
