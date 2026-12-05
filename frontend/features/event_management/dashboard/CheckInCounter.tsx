import type { DashboardKpis, EventPhase } from "./dashboard.types";
import styles from "./Dashboard.module.css";

type Props = { phase: Exclude<EventPhase, "CANCELLED">; kpis: DashboardKpis };

const labels = {
  NOT_STARTED: "Check-in opens when the event starts",
  IN_PROGRESS: "Live check-in",
  ENDED: "Final attendance",
};

export default function CheckInCounter({ phase, kpis }: Props) {
  const waiting = phase === "NOT_STARTED";

  return (
    <section className={styles.counter}>
      <div>
        <span className={styles.counterLabel}>{labels[phase]}</span>
        <p className={styles.counterValue}>{waiting ? kpis.confirmed : `${kpis.present} / ${kpis.confirmed}`}</p>
        <span>{waiting ? "participants expected" : "participants present"}</span>
      </div>
      {!waiting && (
        <div className={styles.counterProgress}>
          <progress className={styles.progress} value={kpis.attendanceRate} max={100} aria-label="Attendance rate" />
          <div className={styles.row}>
            <span>{kpis.attendanceRate}% attendance</span>
            <span>{kpis.absent} {phase === "ENDED" ? "absent" : "not arrived yet"}</span>
          </div>
        </div>
      )}
    </section>
  );
}
