"use client";

import { useCallback, useEffect, useState } from "react";

import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";

import ParticipantEventCard from "./ParticipantEventCard";
import EmptyState from "@/components/shared/EmptyState/EmptyState";

import styles from "./ParticipantEventsPage.module.css";

export default function ParticipantEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    try {
      const data = await eventService.getAvailableEvents();
      setEvents(data);
      setError("");
    } catch (err) {
      console.error("Erreur chargement événements :", err);
      setError("Impossible de charger les événements disponibles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    eventService
      .getAvailableEvents()
      .then((data) => {
        if (cancelled) return;
        setEvents(data);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Erreur chargement événements :", err);
        setError("Impossible de charger les événements disponibles.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function retry() {
    setLoading(true);
    setError("");
    void loadEvents();
  }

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
            onClick={retry}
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
