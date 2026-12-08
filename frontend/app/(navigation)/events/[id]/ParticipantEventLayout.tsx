"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";

import {
  EventDetailsProvider,
  useEventDetails,
} from "@/features/navigation/events/EventDetailsProvider";

import ParticipantEventNav from "@/features/navigation/events/ParticipantEventNav";
import ParticipantEventSidebar from "@/features/navigation/events/ParticipantEventSidebar";

import styles from "./layout.module.css";

function EventLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { event, loading, error } = useEventDetails();
  const router = useRouter();

  return (
    <main className={styles.page}>
      <button
        className={styles.back}
        onClick={() => router.push("/events")}
      >
        ← Retour aux événements
      </button>

      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>
            Eventina · Espace participant
            {event ? ` · ${event.categorie}` : ""}
          </p>

          <h1>{event?.title ?? "Événement"}</h1>
        </div>
      </header>

      {event && <ParticipantEventNav />}

      <div className={styles.content}>
        <section className={styles.mainContent}>
          {loading && (
            <p className={styles.state}>
              Chargement de l&apos;événement...
            </p>
          )}

          {!loading && (error || !event) && (
            <div className={styles.state}>
              <p>{error || "Événement introuvable."}</p>

              <button onClick={() => router.push("/events")}>
                Retour aux événements
              </button>
            </div>
          )}

          {/* Always render the segment so Next.js can validate instant navigation. */}
          {children}
        </section>

        <ParticipantEventSidebar />
      </div>
    </main>
  );
}

export default function ParticipantEventLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className={styles.state}>
          Chargement de l&apos;événement...
        </main>
      }
    >
      <EventDetailsProvider>
        <EventLayoutContent>
          {children}
        </EventLayoutContent>
      </EventDetailsProvider>
    </Suspense>
  );
}
