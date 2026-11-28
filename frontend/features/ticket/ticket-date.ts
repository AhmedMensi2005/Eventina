import type { Ticket } from "@/types/ticket";

export function formatTicketDate(ticket: Pick<Ticket, "startsAt" | "timeZone">) {
  // UTC is a formatting device for wall time, never an asserted event timezone.
  // Parsing in the viewer's zone can shift a local time during a DST transition.
  const eventDate = new Date(ticket.timeZone ? ticket.startsAt : `${ticket.startsAt}Z`);
  const timeZone = ticket.timeZone || "UTC";
  return {
    date: new Intl.DateTimeFormat("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone,
    }).format(eventDate),
    time: new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit", minute: "2-digit", timeZoneName: ticket.timeZone ? "short" : undefined, timeZone,
    }).format(eventDate),
  };
}
