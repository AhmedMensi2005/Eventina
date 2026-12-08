"use client";

import { useEventDetails } from "@/features/navigation/events/EventDetailsProvider";
import EventPlanning from "@/features/event_management/planning/EventPlanning";

export default function ParticipantPlanningContent() {
  const { eventId, event, loading, error } = useEventDetails();
  if (error) return <p role="alert">{error}</p>;
  if (loading || !event || event.id !== eventId) return <p role="status">Loading event…</p>;
  if (event.status !== "PUBLISHED" || event.privacy !== "PUBLIC") {
    return <p role="alert">This schedule is not public.</p>;
  }

  return <EventPlanning key={eventId} event={event} />;
}
