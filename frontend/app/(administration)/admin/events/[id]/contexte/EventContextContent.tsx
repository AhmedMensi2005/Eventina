"use client";

import { useEventDetails } from "@/features/event_management/event_layout/EventDetailsProvider";

import ContextIntroduction from "@/features/event_management/contexte/ContextIntroduction";
import ContextWhyMeet from "@/features/event_management/contexte/ContextWhyMeet";
import ContextObjectives from "@/features/event_management/contexte/ContextObjectives";

import styles from "./page.module.css";

export default function EventContextContent() {
  const { event, loading, error } = useEventDetails();

  if (loading) {
    return (
      <main className={styles.page}>
        <p className={styles.state}>
          Chargement du contexte...
        </p>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className={styles.page}>
        <p className={styles.error} role="alert">
          {error ?? "Événement introuvable."}
        </p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.contextContent}>
        {event.imageUrl && (
          <div className={styles.cover}>
            <img
              src={event.imageUrl}
              alt={`Couverture de ${event.title}`}
            />
          </div>
        )}

        <ContextIntroduction
          subtitle="LE SENS DE CETTE RENCONTRE"
          title={event.title}
          description={event.description}
        />

        <ContextWhyMeet description={event.whyMeet} />

        <ContextObjectives objectives={event.objectives} />
      </div>
    </main>
  );
}
