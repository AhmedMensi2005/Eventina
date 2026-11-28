import "server-only";

import { getMockTicket } from "@/features/ticket/ticket.mock";
import type { Ticket, TicketResult } from "@/types/ticket";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTicket(
  value: Record<string, unknown>,
): value is Record<string, unknown> & Ticket {
  const fields = [
    "participantName",
    "eventTitle",
    "startsAt",
    "location",
    "qrToken",
  ];
  if (
    !fields.every(
      (key) => typeof value[key] === "string" && value[key].trim().length > 0,
    )
  ) {
    return false;
  }

  // Require an explicit offset so the server's local time cannot shift the event.
  if (
    !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value.startsAt as string) ||
    !Number.isFinite(Date.parse(value.startsAt as string))
  ) {
    return false;
  }

  // Bound the QR payload to a size that can be reliably encoded and displayed.
  if (Buffer.byteLength(value.qrToken as string, "utf8") > 1500) return false;

  if (value.timeZone !== undefined) {
    if (typeof value.timeZone !== "string" || !value.timeZone.trim())
      return false;
    try {
      new Intl.DateTimeFormat("en", { timeZone: value.timeZone });
    } catch {
      return false;
    }
  }

  return value.status === "APPROVED";
}

export async function getTicket(accessToken: string): Promise<TicketResult> {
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
    process.env.TICKET_USE_MOCKS !== "false" &&
    !process.env.TICKET_API_URL;
  if (useMocks) return getMockTicket(accessToken);

  try {
    // Set to the Spring Boot ticket collection URL, including any /api prefix.
    const endpoint =
      process.env.TICKET_API_URL || "http://localhost:8080/tickets";
    const response = await fetch(
      `${endpoint.replace(/\/$/, "")}/${encodeURIComponent(accessToken)}`,
      {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
        redirect: "error",
      },
    );

    if ([400, 401, 404].includes(response.status)) return { state: "invalid" };
    if (response.status === 410) return { state: "revoked" };
    if (!response.ok) return { state: "error" };

    const payload: unknown = await response.json();
    if (!isRecord(payload)) return { state: "error" };
    if (payload.status === "REVOKED") return { state: "revoked" };
    if (["PENDING", "REJECTED", "INVALID"].includes(String(payload.status))) {
      return { state: "invalid" };
    }
    if (!isTicket(payload)) return { state: "error" };

    // Only the expected display fields leave the adapter, even if the API adds PII.
    const ticket: Ticket = {
      status: "APPROVED",
      participantName: payload.participantName,
      eventTitle: payload.eventTitle,
      startsAt: payload.startsAt,
      location: payload.location,
      timeZone: payload.timeZone,
      qrToken: payload.qrToken,
    };
    return { state: "approved", ticket, isMock: false };
  } catch {
    // Do not log the URL, response body, or error: they may contain bearer tokens.
    return { state: "error" };
  }
}
