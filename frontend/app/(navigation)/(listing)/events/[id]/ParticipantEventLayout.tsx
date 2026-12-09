"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  EventDetailsProvider,
  useEventDetails,
} from "@/features/navigation/events/EventDetailsProvider";
import { EventRegistrationProvider } from "@/features/navigation/events/EventRegistrationProvider";
import EventHeaderCard from "@/features/navigation/events/EventHeaderCard";
import OrganizerCard from "@/features/navigation/events/OrganizerCard";
import RegistrationCard from "@/features/navigation/events/RegistrationCard";

import styles from "./layout.module.css";

// The public navbar and footer come from the (listing) layout, so this page adds none.
function EventLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { event, loading, error } = useEventDetails();
  const router = useRouter();

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <Link href="/events" className={styles.back}>← All events</Link>

        {event && <EventHeaderCard event={event} />}

        {loading && <p className={styles.state} role="status">Loading event…</p>}

        {!loading && (error || !event) && (
          <div className={styles.state}>
            <p>{error || "Event not found."}</p>

            <button onClick={() => router.push("/events")}>
              Back to events
            </button>
          </div>
        )}

        <div className={styles.content}>
          <section className={styles.mainContent}>
            {/* Always render the segment so Next.js can validate instant navigation. */}
            {children}
          </section>

          {event && (
            <aside className={styles.side}>
              <RegistrationCard />
              <OrganizerCard />
            </aside>
          )}
        </div>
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
          Loading event…
        </main>
      }
    >
      <EventDetailsProvider>
        <EventRegistrationProvider>
          <EventLayoutContent>
            {children}
          </EventLayoutContent>
        </EventRegistrationProvider>
      </EventDetailsProvider>
    </Suspense>
  );
}
