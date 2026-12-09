"use client";

import Link from "next/link";
import { useEventDetails } from "./EventDetailsProvider";
import { useEventRegistration } from "./EventRegistrationProvider";
import { registrationCopy, ticketHref } from "./eventPresentation";
import styles from "./EventPage.module.css";

export default function RegistrationCard() {
  const { eventId } = useEventDetails();
  const state = useEventRegistration();
  const copy = registrationCopy(state);
  const ticket = ticketHref(state);

  return (
    <section className={styles.card} aria-live="polite">
      <div className={styles.cardHead}>
        <span className={styles.sub}>Your registration</span>
        <span className={styles.stateTitle}>{copy.title}</span>
      </div>
      <span className={styles.sub}>{copy.text}</span>
      {state.kind === "none" && (
        <Link href={`/events/${eventId}/join-form`} className={styles.button}>Register</Link>
      )}
      {ticket && (
        <Link href={ticket} className={styles.button}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M20 20v.01" />
          </svg>
          View my ticket
        </Link>
      )}
    </section>
  );
}
