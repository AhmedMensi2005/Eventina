
import Link from "next/link";
import styles from "./ViewEvent.module.css";

type ViewEventProps = {
  eventId: number | string;
};

export default function ViewEvent({ eventId }: ViewEventProps) {
  return (
    <Link
      href={`/admin/events/${eventId}/contexte`}
      className={styles.viewButton}
    >
      View event
    </Link>
  );
}
