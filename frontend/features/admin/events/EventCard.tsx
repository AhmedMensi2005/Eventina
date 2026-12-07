

import type { Event, EventStatus } from "@/types/event";
import styles from "./EventCard.module.css";
import ViewEvent from "./ViewEvent";

type EventCardProps = {
  event: Event;
};

const statusLabels: Record<EventStatus, string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  CANCELLED: "Annulé",
};

const statusClasses: Record<EventStatus, string> = {
  DRAFT: styles.draft,
  PUBLISHED: styles.published,
  CANCELLED: styles.cancelled,
};

export default function EventCard({ event }: EventCardProps) {
  const startDate = new Date(event.startsAt);
  const endDate = new Date(event.endsAt);

  const isValidDate =
    !Number.isNaN(startDate.getTime()) &&
    !Number.isNaN(endDate.getTime());

  const formattedDate = isValidDate
    ? startDate.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Date indisponible";

  const formattedStartTime = isValidDate
    ? startDate.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const formattedEndTime = isValidDate
    ? endDate.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <article className={styles.card}>
      {/* Image et informations superposées */}
      <div
        className={styles.cover}
        style={{
          backgroundImage: `linear-gradient(rgba(37, 21, 28, 0.2), rgba(37, 21, 28, 0.2)), url("${event.imageUrl || "/images/event-cover.jpg"}")`,
        }}
      >
        <div className={styles.coverOverlay}>
          <span className={styles.date}>
            {formattedDate}
          </span>

          <h2 className={styles.title}>
            {event.title}
          </h2>

          <span className={styles.time}>
            {isValidDate
              ? `${formattedStartTime} - ${formattedEndTime}`
              : ""}
          </span>
        </div>

        <span className={styles.participants}>
          ♙ {event.capacity} places
        </span>
      </div>

      {/* Informations de l'événement */}
      <div className={styles.content}>
        <div className={styles.infoRow}>
          <span className={styles.icon}>⌖</span>
          <span>{event.location}</span>
        </div>

        <div className={styles.infoRow}>
          <span className={styles.icon}>◎</span>
          <span>{event.categorie}</span>

          <span
            className={`${styles.status} ${statusClasses[event.status]}`}
          >
            {statusLabels[event.status]}
          </span>
        </div>

        {/* Bouton Voir l'événement */}
        <ViewEvent eventId={event.id} />
      </div>
    </article>
  );
}
