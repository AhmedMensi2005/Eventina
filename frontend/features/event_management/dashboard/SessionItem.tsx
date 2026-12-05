import type { DashboardSession, SessionState } from "./dashboard.types";
import { formatDay, formatTime } from "./formatDateTime";
import styles from "./Dashboard.module.css";

const stateLabels: Record<SessionState, string> = { PAST: "Done", CURRENT: "Now", UPCOMING: "Upcoming" };

export default function SessionItem({ session }: { session: DashboardSession }) {
  return (
    <li className={styles.session}>
      <span className={styles.muted}>
        {formatDay(session.startsAt)} · {formatTime(session.startsAt)} – {formatTime(session.endsAt)}
      </span>
      <strong>{session.title}</strong>
      <span className={styles.badge} data-current={session.state === "CURRENT"}>{stateLabels[session.state]}</span>
    </li>
  );
}
