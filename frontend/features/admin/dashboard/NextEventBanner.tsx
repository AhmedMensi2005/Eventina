import { formatDate, getCountdown } from "./companyDashboardData";
import type { NextEvent } from "./companyDashboard.types";
import Countdown from "./Countdown";
import styles from "./NextEventBanner.module.css";

type Props = { event: NextEvent | null; now: string };

export default function NextEventBanner({ event, now }: Props) {
  const fill = event && event.capacity > 0 ? Math.min((event.accepted * 100) / event.capacity, 100) : 0;

  return (
    <section className={styles.banner} aria-label="Next event">
      <div className={styles.details}>
        <span className={styles.label}>Next event</span>
        <h2 className={styles.title}>{event ? event.title : "No upcoming event"}</h2>
        <span className={styles.meta}>
          {event ? `${formatDate(event.startsAt)}, published` : "Create an event to see its countdown here."}
        </span>
        <div className={styles.seats}>
          <div className={styles.track} aria-hidden="true">
            <div className={styles.fill} style={{ width: `${fill}%` }} />
          </div>
          <span>{event?.accepted ?? 0} of {event?.capacity ?? 0} seats taken</span>
        </div>
      </div>
      <Countdown {...(event ? getCountdown(event.startsAt, now) : { days: "0", hours: "00", minutes: "00" })} />
    </section>
  );
}
