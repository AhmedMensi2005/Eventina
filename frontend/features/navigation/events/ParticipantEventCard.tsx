
import Link from "next/link";
import type { Event } from "@/types/event";
import styles from "./ParticipantEventCard.module.css";

type Props = {
  event: Event;
};

export default function ParticipantEventCard({ event }: Props) {
  const startDate = new Date(event.startsAt);
  const endDate = new Date(event.endsAt);

  const validStartDate = !Number.isNaN(startDate.getTime());
  const validEndDate = !Number.isNaN(endDate.getTime());

  const date = validStartDate
    ? startDate.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Date indisponible";

  const startTime = validStartDate
    ? startDate.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const endTime = validEndDate
    ? endDate.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <article className={styles.card}>
      <div
        className={styles.cover}
        style={{
          backgroundImage: `linear-gradient(rgba(37, 21, 28, 0.2), rgba(37, 21, 28, 0.2)), url("${event.imageUrl || "/images/event-cover.jpg"}")`,
        }}
      >
        <div className={styles.coverOverlay}>
          <span className={styles.date}>{date}</span>

          <h2 className={styles.title}>{event.title}</h2>

          <span className={styles.time}>
            {validStartDate && validEndDate
              ? `${startTime} - ${endTime}`
              : ""}
          </span>
        </div>

        <span className={styles.participants}>
          ♙ {event.capacity} places
        </span>
      </div>

      <div className={styles.content}>
        <div className={styles.infoRow}>
          <span className={styles.icon} aria-hidden="true">⌖</span>
          <span>{event.location || "Lieu à préciser"}</span>
        </div>

        <div className={styles.infoRow}>
          <span className={styles.icon} aria-hidden="true">◎</span>
          <span>{event.categorie || "Autre"}</span>
        </div>

        <Link
          className={styles.viewButton}
          href={`/events/${event.id}`}
        >
          Consulter l&apos;événement →
        </Link>
      </div>
    </article>
  );
}
