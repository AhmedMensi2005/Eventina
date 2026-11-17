
import Link from "next/link";
import type { Event, EventStatus } from "@/types/event";
import styles from "./EventCard.module.css";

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

  const formattedDate = startDate.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const formattedStartTime = startDate.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const formattedEndTime = endDate.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const isValidDate =
    !Number.isNaN(startDate.getTime()) &&
    !Number.isNaN(endDate.getTime());

  return (
    <article className={styles.card}>
      {/* Image et informations superposées */}
      <div className={styles.cover}>
        <div className={styles.coverOverlay}>
          <span className={styles.date}>
            {isValidDate ? formattedDate : "Date indisponible"}
          </span>

          <h2 className={styles.title}>{event.title}</h2>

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

        <Link
          href={`/admin/events/${event.id}`}
          className={styles.viewButton}
        >
          Voir l'événement
        </Link>
      </div>
    </article>
  );
}
