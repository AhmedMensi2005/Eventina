import Link from "next/link";
import StatusPill from "./StatusPill";
import { toRecentRows, toStatusCounts } from "./companyProfileData";
import type { CompanyProfileData } from "./companyProfile.types";
import styles from "./CompanyProfile.module.css";

type Props = Pick<CompanyProfileData, "eventsByState" | "recentEvents">;

export default function CompanyEventsCard({ eventsByState, recentEvents }: Props) {
  return (
    <section className={`${styles.card} ${styles.events}`}>
      <div className={styles.cardHeader}>
        <h2>Events</h2>
        <Link href="/admin/events" className={styles.link}>See all events →</Link>
      </div>
      <div className={styles.pills}>
        {toStatusCounts(eventsByState).map((status) => (
          <StatusPill key={status.id} color={status.color} label={`${status.label}: ${status.count}`} />
        ))}
      </div>
      <h3 className="text-overline">Recent events</h3>
      {recentEvents.length === 0 ? (
        <span className={styles.muted}>No events yet. Created events will appear here.</span>
      ) : (
        <ul className={styles.recent}>
          {toRecentRows(recentEvents).map((event) => (
            <li key={event.id} className={styles.line}>
              <span className={styles.stack}>
                <strong>{event.title}</strong>
                <span className={styles.muted}>{event.date}</span>
              </span>
              <StatusPill color={event.color} label={event.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
