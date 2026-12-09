"use client";

import { useEventDetails } from "@/features/event_management/event_layout/EventDetailsProvider";

import ContextIntroduction from "@/features/event_management/contexte/ContextIntroduction";
import ContextWhyMeet from "@/features/event_management/contexte/ContextWhyMeet";
import ContextObjectives from "@/features/event_management/contexte/ContextObjectives";
import ContextLocation from "@/features/event_management/contexte/ContextLocation";

import styles from "./page.module.css";

export default function EventContextContent() {
  const { event, loading, error } = useEventDetails();

  if (loading) {
    return (
      <main className={styles.page}>
        <p className={styles.state}>
          Loading the context...
        </p>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className={styles.page}>
        <p className={styles.error} role="alert">
          {error ?? "Event not found."}
        </p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.contextContent}>
        <div className={styles.cover}>
          <img
            src={event.imageUrl || "/images/eventina-logo.svg"}
            alt={`Cover of ${event.title}`}
          />
        </div>

        <ContextIntroduction
          subtitle="THE MEANING OF THIS MEETUP"
          title={event.title}
          description={event.description}
        />

        <ContextWhyMeet
          title="Why meet?"
          description={event.whyMeet}
        />

        <ContextObjectives
          title="Objectives of this meetup"
          objectives={event.objectives}
        />

        <ContextLocation location={event.location} />
      </div>
    </main>
  );
}
