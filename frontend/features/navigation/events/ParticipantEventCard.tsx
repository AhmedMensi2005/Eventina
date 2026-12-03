import Link from "next/link";
import type { Event } from "@/types/event";
import styles from "./ParticipantEventCard.module.css";

type ParticipantEventCardProps = { event: Event };

export default function ParticipantEventCard({ event }: ParticipantEventCardProps) {
  const startsAt = new Date(event.startsAt);
  const endsAt = new Date(event.endsAt);
  const validDate = !Number.isNaN(startsAt.getTime()) && !Number.isNaN(endsAt.getTime());
  const date = validDate ? startsAt.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "Date à confirmer";
  const time = validDate ? `${startsAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} – ${endsAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "";

  return (
    <article className={styles.card}>
      <div
        className={styles.cover}
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(84, 37, 54, .82), rgba(135, 63, 85, .6)), url("${event.imageUrl || "/images/event-cover.jpg"}")`,
        }}
      >
        <div className={styles.coverContent}><span>{date}</span><h2>{event.title}</h2><small>{time}</small></div>
        <span className={styles.capacity}>{event.capacity} places</span>
      </div>
      <div className={styles.content}>
        <p className={styles.meta}><span aria-hidden="true">⌖</span>{event.location}</p>
        <p className={styles.meta}><span aria-hidden="true">◈</span>{event.categorie}</p>
        <p className={styles.description}>{event.description}</p>
        <Link className={styles.button} href={`/events/${event.id}`}>Consulter l’événement <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}
