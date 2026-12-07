"use client";

import Link from "next/link";
import { useEventDetails } from "./EventDetailsProvider";

export default function ParticipantEventSidebar() {
  const { event, loading, error } = useEventDetails();

  if (loading || error || !event) return null;

  const startDate = new Date(event.startsAt);
  const formattedDate = Number.isNaN(startDate.getTime())
    ? "Date à confirmer"
    : new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(startDate);

  return (
    <aside
      style={{
        padding: "22px",
        borderRadius: "16px",
        background: "var(--color-surface, #FFFDF9)",
        border: "1px solid var(--color-border, #E4D6C6)",
      }}
    >
      <p style={{ color: "var(--color-muted, #6B5560)" }}>
        ÉVÉNEMENT
      </p>

      <h2 style={{ color: "var(--color-primary, #542536)" }}>
        {event.title}
      </h2>

      <p>{formattedDate}</p>
      <p>{event.location}</p>
      <p>{event.categorie}</p>

      <Link href="/events">
        ← Retour aux événements
      </Link>
    </aside>
  );
}