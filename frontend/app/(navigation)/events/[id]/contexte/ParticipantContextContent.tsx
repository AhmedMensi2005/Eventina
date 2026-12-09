"use client";

import { useEventDetails } from "@/features/navigation/events/EventDetailsProvider";

import ContextIntroduction from "@/features/event_management/contexte/ContextIntroduction";
import ContextWhyMeet from "@/features/event_management/contexte/ContextWhyMeet";
import ContextObjectives from "@/features/event_management/contexte/ContextObjectives";

import styles from "./page.module.css";

export default function ParticipantContextContent() {
  const { event } = useEventDetails();

  if (!event) return null;

  return (
    <div className={styles.context}>
      <section className={styles.cover}>
        <div
          className={styles.coverImage}
          style={{
            backgroundImage: `linear-gradient(rgba(37, 21, 28, .25), rgba(37, 21, 28, .55)), url("${event.imageUrl || "/images/eventina-logo.svg"}")`,
          }}
        >
          <span>{event.categorie}</span>
          <h2>{event.title}</h2>
        </div>
      </section>

      {event.description?.trim() && (
        <ContextIntroduction
          subtitle="LE SENS DE CETTE RENCONTRE"
          title="Présentation de l'événement"
          description={event.description}
        />
      )}

      <ContextWhyMeet description={event.whyMeet} />

      <ContextObjectives objectives={event.objectives} />
    </div>
  );
}
