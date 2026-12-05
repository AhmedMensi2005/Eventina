
"use client";

import { useState } from "react";

import EventModel from "./eventmodel";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";

import styles from "./CreateEvent.module.css";

type CreateEventProps = {
  onEventCreated: (event: Event) => void;
};

export default function CreateEvent({
  onEventCreated,
}: CreateEventProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleOpen = () => {
    setIsOpen(true);
  };

  const handleClose = () => {
    if (isSubmitting) return;

    setIsOpen(false);
  };

  const handleCreate = async (
    eventData: Omit<Event, "id">
  ) => {
    try {
      setIsSubmitting(true);

      // Envoyer les données au backend
      const createdEvent =
        await eventService.createEvent(eventData);

      // Ajouter le nouvel événement dans PageEvent
      onEventCreated(createdEvent);

      // Fermer le formulaire
      setIsOpen(false);
    } catch (err) {
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={styles.createButton}
        onClick={handleOpen}
      >
        <span className={styles.plus}>+</span>
        Créer un événement
      </button>

      {isOpen && (
        <EventModel
          onClose={handleClose}
          onSubmit={handleCreate}
          isSubmitting={isSubmitting}
        />
      )}
    </>
  );
}

