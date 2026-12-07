import { getMockTicket } from "@/features/ticket/ticket.mock";
import type { Ticket, TicketResult } from "@/types/ticket";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function displayTicket(payload: Record<string, unknown>): Ticket | null {
  const participant = payload.participant;
  const event = payload.event;
  if (!isRecord(participant) || !isRecord(event)) return null;
  const { firstName, lastName } = participant;
  const { title, startsAt, location } = event;
  const { qrToken } = payload;
  if (
    ![firstName, lastName, title, startsAt, location, qrToken].every(
      (value) => typeof value === "string" && value.trim().length > 0,
    )
  ) return null;

  // Spring's LocalDateTime is event-local wall time, without an invented offset.
  if (typeof startsAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?$/.test(startsAt) ||
      !Number.isFinite(Date.parse(startsAt))) return null;
  if (typeof qrToken !== "string" || new TextEncoder().encode(qrToken).length > 1500)
    return null;

  return {
    status: "APPROVED",
    participantName: `${firstName} ${lastName}`,
    eventTitle: title as string,
    startsAt,
    location: location as string,
    qrToken,
  };
}

export async function getTicket(accessToken: string, bearerToken?: string | null): Promise<TicketResult> {
  if (
    !accessToken.trim() ||
    accessToken.length > 2048 ||
    /[\s\x00-\x1f\x7f]/.test(accessToken)
  ) {
    return { state: "invalid" };
  }

  // Never serve development tickets in a production build, even if misconfigured.
  const useMocks =
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_TICKET_USE_MOCKS === "true" &&
    !process.env.TICKET_API_URL;
  if (useMocks) return getMockTicket(accessToken);
  if (!bearerToken) return { state: "unauthenticated" };

  try {
    // Set to the Spring Boot ticket collection URL, including any /api prefix.
    const endpoint =
      process.env.TICKET_API_URL ||
      `${(process.env.NEXT_PUBLIC_API_URL || "/api/backend").replace(/\/$/, "")}/api/tickets`;
    const response = await fetch(
      `${endpoint.replace(/\/$/, "")}/${encodeURIComponent(accessToken)}`,
      {
        cache: "no-store",
        headers: { Accept: "application/json", Authorization: `Bearer ${bearerToken}` },
        signal: AbortSignal.timeout(10_000),
        redirect: "error",
      },
    );

    if (response.status === 401) return { state: "unauthenticated" };
    if ([400, 403, 404].includes(response.status)) return { state: "invalid" };
    if (response.status === 410) return { state: "revoked" };
    if (!response.ok) return { state: "error" };

    const payload: unknown = await response.json();
    if (!isRecord(payload)) return { state: "error" };
    if (payload.registrationStatus === "CANCELLED") return { state: "revoked" };
    if (payload.registrationStatus === "PENDING") {
      return { state: "invalid" };
    }
    if (payload.registrationStatus !== "CONFIRMED") return { state: "error" };
    // Drop email, access credentials and IDs before passing data to the view.
    const ticket = displayTicket(payload);
    if (!ticket) return { state: "error" };
    return { state: "approved", ticket, isMock: false };
  } catch {
    // Do not log the URL, response body, or error: they may contain bearer tokens.
    return { state: "error" };
  }
}
