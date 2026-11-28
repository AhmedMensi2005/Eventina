import type { TicketResult } from "@/types/ticket";

/** Explicit demo tokens only: arbitrary links must never appear approved. */
export function getMockTicket(accessToken: string): TicketResult {
  switch (accessToken) {
    case "demo-approved":
      return {
        state: "approved",
        isMock: true,
        ticket: {
          status: "APPROVED",
          participantName: "Amira Ben Salem",
          eventTitle: "Eventina Creative Gathering",
          startsAt: "2027-06-19T09:30:00+01:00",
          timeZone: "Africa/Tunis",
          location: "Dar El Jeld, Tunis, Tunisia",
          qrToken: "eventina:demo:admission:amira-2027",
        },
      };
    case "demo-revoked":
      return { state: "revoked" };
    case "demo-error":
      return { state: "error" };
    default:
      return { state: "invalid" };
  }
}
