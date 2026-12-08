"use client";

import { useEventDetails } from "@/features/event_management/event_layout/EventDetailsProvider";
import EventPlanning from "@/features/event_management/planning/EventPlanning";

export default function PlanningContent() {
  const { eventId, event, loading, error } = useEventDetails();
  if (error) return <p role="alert">{error}</p>;
  if (loading || !event || event.id !== eventId) return <p role="status">Loading event…</p>;

  return <EventPlanning key={eventId} event={event} editable />;
}
