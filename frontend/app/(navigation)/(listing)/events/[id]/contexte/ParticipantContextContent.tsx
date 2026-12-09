"use client";

import { useEventDetails } from "@/features/navigation/events/EventDetailsProvider";

import ContextIntroduction from "@/features/event_management/contexte/ContextIntroduction";
import ContextWhyMeet from "@/features/event_management/contexte/ContextWhyMeet";
import ContextObjectives from "@/features/event_management/contexte/ContextObjectives";

import styles from "./page.module.css";

// The banner, category and title are in the header of the event page, so they are not repeated here.
export default function ParticipantContextContent() {
  const { event } = useEventDetails();

  if (!event) return null;

  return (
    <div className={styles.context}>
      {event.description?.trim() && (
        <ContextIntroduction
          subtitle="ABOUT THIS EVENT"
          title="About the event"
          description={event.description}
        />
      )}

      <ContextWhyMeet title="Why we meet" description={event.whyMeet} />

      <ContextObjectives title="Objectives" objectives={event.objectives} />
    </div>
  );
}
