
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
      <div className={styles.cover} aria-hidden="true"
        style={{ backgroundImage: `url("${event.imageUrl || "/images/eventina-logo.svg"}")` }} />
      <div className={styles.content}>
        <p className={styles.category}>{event.categorie || "Autre"}</p>
        <h3>{event.title}</h3>
        <p>{date}{validStartDate && validEndDate && ` · ${startTime}–${endTime}`}</p>
        <p className={styles.location}>{event.location || "Lieu à préciser"}</p>
        <p className={styles.capacity}>{event.capacity} places</p>
        <Link className={styles.viewButton} href={`/events/${event.id}/contexte`}>
          Voir l&apos;événement
        </Link>
      </div>
    </article>
  );
}
