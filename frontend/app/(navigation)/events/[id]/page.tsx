export const instant = false;

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";
import styles from "./page.module.css";

function ParticipantEventDetailsContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    eventService.getAvailableEventById(Number(id))
      .then((data) => setEvent(data))
      .catch(() => setError("Impossible de charger cet événement."));
  }, [id]);

  if (error) return <main className={styles.state}>{error}</main>;
  if (!event) return <main className={styles.state}>Chargement de l’événement...</main>;

  return (
    <main className={styles.page}>
      <button className={styles.back} type="button" onClick={() => router.back()}>← Retour aux événements</button>
      <article className={styles.article}>
        <div className={styles.hero}><span>{event.categorie}</span><h1>{event.title}</h1></div>
        <div className={styles.body}>
          <p className={styles.date}>{new Date(event.startsAt).toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short" })}</p>
          <p><strong>Lieu</strong> · {event.location}</p>
          <p><strong>Capacité</strong> · {event.capacity} places</p>
          <p className={styles.description}>{event.description}</p>
        </div>
      </article>
    </main>
  );
}

export default function ParticipantEventDetailsPage() {
  return (
    <Suspense fallback={<main className={styles.state}>Chargement...</main>}>
      <ParticipantEventDetailsContent />
    </Suspense>
  );
}
