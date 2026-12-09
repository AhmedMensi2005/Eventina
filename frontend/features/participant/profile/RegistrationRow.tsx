import Link from "next/link";
import type { MyRegistration } from "@/types/registration";
import { statusLabel } from "../registrations/registrationStatus";
import { dayOf, monthOf, registrationMeta } from "./participantProfileData";
import styles from "./ParticipantProfile.module.css";

const TONES = { Accepted: styles.accepted, Pending: styles.pending, Rejected: styles.rejected };

export default function RegistrationRow({ registration }: { registration: MyRegistration }) {
  const { event } = registration;
  const label = statusLabel(registration.status);

  return (
    <Link href={`/events/${event.id}`} className={styles.registration} aria-label={`${event.title}, view event`}>
      <span className={styles.date}>
        <span className={styles.day}>{dayOf(event.startsAt)}</span>
        <span className={styles.month}>{monthOf(event.startsAt)}</span>
      </span>
      <span className={styles.summary}>
        <span className={styles.eventTitle}>{event.title}</span>
        <span className={styles.meta}>{registrationMeta(event)}</span>
      </span>
      <span className={`${styles.status} ${TONES[label]}`}>{label}</span>
      <span className={styles.go}>
        View event
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </span>
    </Link>
  );
}
