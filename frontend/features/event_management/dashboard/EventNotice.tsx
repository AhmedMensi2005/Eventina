import type { EventStatus } from "@/types/event";
import type { EventPhase } from "./dashboard.types";
import styles from "./Dashboard.module.css";

type Props = { phase: EventPhase; eventStatus: EventStatus };

export default function EventNotice({ phase, eventStatus }: Props) {
  if (phase === "CANCELLED") {
    return <p className={styles.notice} role="status">This event is cancelled. Check-in and sessions are not shown.</p>;
  }
  if (eventStatus === "DRAFT") {
    return <p className={styles.notice} role="status">This event is a draft. It is not published yet.</p>;
  }
  return null;
}
