
"use client";

import { useEventDetails } from "./EventDetailsProvider";
import styles from "./EventSideBar.module.css";

function formatDate(date: string) {
  if (!date) return "Non précisée";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Non précisée";
  }

  return parsedDate.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(date: string) {
  if (!date) return "--:--";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "--:--";
  }

  return parsedDate.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EventSideBar() {
  const { event, loading, error } = useEventDetails();

  if (loading) {
    return (
      <aside className={styles.sidebar}>
        <p>Chargement des détails...</p>
      </aside>
    );
  }

  if (error || !event) {
    return (
      <aside className={styles.sidebar}>
        <p>{error || "Événement introuvable."}</p>
      </aside>
    );
  }

  return (
    <aside className={styles.sidebar}>
      <section className={styles.eventDetails}>
        <h2 className={styles.title}>Détails de l'événement</h2>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Date</span>
          <span className={styles.detailValue}>
            {formatDate(event.startsAt)}
          </span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Horaires</span>
          <span className={styles.detailValue}>
            {formatTime(event.startsAt)} – {formatTime(event.endsAt)}
          </span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Lieu</span>
          <span className={styles.detailValue}>
            {event.location || "Non précisé"}
          </span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Capacité</span>
          <span className={styles.detailValue}>
            {event.capacity} places
          </span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Catégorie</span>
          <span className={styles.detailValue}>
            {event.categorie}
          </span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Statut</span>
          <span className={styles.detailValue}>
            {event.status}
          </span>
        </div>
      </section>

      <section className={styles.organizerCard}>
        <h2 className={styles.title}>Description</h2>

        <p className={styles.description}>
          {event.description || "Aucune description disponible."}
        </p>
      </section>
    </aside>
  );
}
