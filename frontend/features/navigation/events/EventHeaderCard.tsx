"use client";

import type { CSSProperties } from "react";
import type { Event } from "@/types/event";
import { eventDate, eventTime } from "./eventPresentation";
import ParticipantEventNav from "./ParticipantEventNav";
import styles from "./EventPage.module.css";

const ICON = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export default function EventHeaderCard({ event }: { event: Event }) {
  // The event's own picture when it has one; otherwise the plain banner of the design.
  const banner: CSSProperties | undefined = event.imageUrl
    ? { backgroundImage: `url("${event.imageUrl}")` }
    : undefined;
  const time = eventTime(event);

  return (
    <header className={`${styles.card} ${styles.header}`}>
      <div className={styles.banner} style={banner} aria-hidden="true">
        {!banner && (
          <>
            <span className={styles.circleLarge} />
            <span className={styles.circleSmall} />
          </>
        )}
      </div>
      <div className={styles.headerBody}>
        <div className={styles.pillRow}>
          <span className={styles.categoryPill}>{event.categorie}</span>
        </div>
        <h1 className={styles.title}>{event.title}</h1>
        <div className={styles.metaList}>
          <span className={styles.meta}>
            <svg {...ICON}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
            {eventDate(event)}
          </span>
          {time && (
            <span className={styles.meta}>
              <svg {...ICON}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
              {time}
            </span>
          )}
          {event.location && (
            <span className={styles.meta}>
              <svg {...ICON}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              {event.location}
            </span>
          )}
        </div>
      </div>
      <ParticipantEventNav />
    </header>
  );
}
