import { formatDate } from "./companyDashboardData";
import type { CompanyEvent } from "./companyDashboard.types";
import { EVENT_STATES } from "./eventStates";
import styles from "./CompanyDashboard.module.css";

export default function EventRow({ event }: { event: CompanyEvent }) {
  const state = EVENT_STATES.find((item) => item.id === event.state);
  const fill = event.capacity > 0 ? Math.min((event.accepted * 100) / event.capacity, 100) : 0;

  return (
    <tr>
      <td className={styles.name}>{event.title}</td>
      <td className={styles.muted}>{formatDate(event.startsAt)}</td>
      <td>
        <span className={styles.pill}>
          <span className={styles.dot} style={{ background: state?.color }} aria-hidden="true" />
          {state?.label}
        </span>
      </td>
      <td>
        <div className={styles.seats}>
          <div className={styles.track} aria-hidden="true">
            <div className={styles.fill} style={{ width: `${fill}%` }} />
          </div>
          <span>{event.accepted} / {event.capacity}</span>
        </div>
      </td>
      <td className={styles.muted}>{event.attendanceRate === null ? "—" : `${event.attendanceRate}%`}</td>
    </tr>
  );
}
