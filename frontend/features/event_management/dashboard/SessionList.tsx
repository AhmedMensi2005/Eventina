import type { DashboardSession } from "./dashboard.types";
import SessionItem from "./SessionItem";
import styles from "./Dashboard.module.css";

export default function SessionList({ sessions }: { sessions: DashboardSession[] }) {
  return (
    <section className={styles.card}>
      <div className={styles.row}>
        <h2>Sessions</h2>
        <span className={styles.muted}>{sessions.length} in total</span>
      </div>
      {sessions.length === 0 ? (
        <p className={styles.muted}>No sessions have been added to this event yet.</p>
      ) : (
        <ul className={styles.sessions}>
          {sessions.map((session) => (
            <SessionItem key={session.id} session={session} />
          ))}
        </ul>
      )}
    </section>
  );
}
