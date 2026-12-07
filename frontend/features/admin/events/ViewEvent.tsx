
import Link from "next/link";
import styles from "./ViewEvent.module.css";

type ViewEventProps = {
  eventId: number | string;
};

export default function ViewEvent({ eventId }: ViewEventProps) {
  return (
    <Link
      href={`/admin/events/${eventId}/planning`}
      className={styles.viewButton}
    >
      Voir l&apos;événement
    </Link>
  );
}
