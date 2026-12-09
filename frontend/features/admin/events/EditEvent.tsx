
"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { createPortal } from "react-dom";

import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";

import styles from "./EditEvent.module.css";

// The form is only downloaded when the user opens the modal.
const EventModel = dynamic(() => import("./EventModel"), {
  ssr: false,
});

type EditEventProps = {
  event: Event;
  onEventUpdated: (event: Event) => void;
};

export default function EditEvent({
  event,
  onEventUpdated,
}: EditEventProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) return;
    setIsOpen(false);
  };

  const handleUpdate = async (eventData: Omit<Event, "id">) => {
    try {
      setIsSubmitting(true);

      const updatedEvent = await eventService.updateEvent(
        event.id,
        eventData
      );

      onEventUpdated(updatedEvent);
      setIsOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={styles.editButton}
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
      >
        Edit
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <EventModel
            onClose={handleClose}
            onSubmit={handleUpdate}
            isSubmitting={isSubmitting}
            initialEvent={event}
          />,
          document.body
        )}
    </>
  );
}
