
"use client";

import { useState } from "react";
import EventModel from "./eventmodel";
import styles from "./CreateEvent.module.css";

export default function CreateEvent() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={styles.createButton}
        onClick={() => setIsOpen(true)}
      >
        <span className={styles.plus}>+</span>
        Créer un événement
      </button>

      {isOpen && (
        <EventModel
          onClose={() => setIsOpen(false)}
          onSubmit={(eventData) => {
            console.log("Nouvel événement :", eventData);
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}
