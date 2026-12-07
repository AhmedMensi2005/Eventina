"use client";

import { useEffect, useState } from "react";

import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";

import ParticipantEventCard from "./ParticipantEventCard";
import EmptyState from "@/components/shared/EmptyState/EmptyState";

import styles from "./ParticipantEventsPage.module.css";

export default function ParticipantEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadEvents() {
    try {
      setLoading(true);
      setError("");

      const data = await eventService.getAvailableEvents();
      setEvents(data);
    } catch (err) {
      console.error("Erreur chargement événements :", err);
      setError("Impossible de charger les événements disponibles.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents();
  }, []);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>DÉCOUVRIR</p>

          <h1 className={styles.title}>Événements à venir</h1>

          <p className={styles.description}>
            Découvrez les événements et consultez leurs informations.
          </p>
        </div>

        {!loading && !error && events.length > 0 && (
          <span className={styles.count}>
            {events.length}{" "}
            {events.length === 1 ? "événement" : "événements"}
          </span>
        )}
      </header>

      {loading ? (
        <p className={styles.state} role="status">
          Chargement des événements...
        </p>
      ) : error ? (
        <section className={styles.errorState} role="alert">
          <p>{error}</p>

          <button
            type="button"
            className={styles.retryButton}
            onClick={() => void loadEvents()}
          >
            Réessayer
          </button>
        </section>
      ) : events.length === 0 ? (
        <EmptyState
          title="Aucun événement disponible"
          description="Les événements seront affichés ici dès leur publication."
        />
      ) : (
        <div className={styles.grid}>
          {events.map((event) => (
            <ParticipantEventCard
              key={event.id}
              event={event}
            />
          ))}
        </div>
      )}
    </main>
  );
}
