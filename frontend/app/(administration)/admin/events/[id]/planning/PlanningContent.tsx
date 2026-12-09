"use client";

import { useEffect, useState } from "react";
import { useEventDetails } from "@/features/event_management/event_layout/EventDetailsProvider";
import EventPlanning from "@/features/event_management/planning/EventPlanning";
import { getCurrentUser } from "@/services/auth.service ";

export default function PlanningContent() {
  const { eventId, event, loading, error } = useEventDetails();
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    getCurrentUser()
      .then((user) => setCanEdit(user.role === "ADMIN" || user.role === "MANAGER"))
      .catch(() => setCanEdit(false));
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (loading || !event || event.id !== eventId) {
    return <p role="status">Loading event...</p>;
  }

  return <EventPlanning key={eventId} event={event} editable={canEdit} />;
}
