export interface Ticket {
  status: "APPROVED";
  participantName: string;
  eventTitle: string;
  startsAt: string;
  location: string;
  /** IANA event time zone. UTC is used when omitted by the API. */
  timeZone?: string;
  qrToken: string;
}

export type TicketResult =
  | { state: "approved"; ticket: Ticket; isMock: boolean }
  | { state: "invalid" | "revoked" | "error" };
