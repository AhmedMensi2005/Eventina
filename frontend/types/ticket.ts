export interface Ticket {
  status: "APPROVED";
  participantName: string;
  eventTitle: string;
  startsAt: string;
  location: string;
  /** IANA zone for demo data; backend LocalDateTime uses event-local wall time. */
  timeZone?: string;
  qrToken: string;
}

export type TicketResult =
  | { state: "approved"; ticket: Ticket; isMock: boolean }
  | { state: "invalid" | "revoked" | "error" | "unauthenticated" };
