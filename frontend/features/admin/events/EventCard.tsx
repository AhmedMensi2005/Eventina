
import type { Event, EventStatus } from "@/types/event";
import { formatEventCategory } from "@/types/event";
import styles from "./EventCard.module.css";
import ViewEvent from "./ViewEvent";
import EditEvent from "./EditEvent";

type EventCardProps = {
  event: Event;
  /** Only admins and managers may edit an event. */
  canManage?: boolean;
  onEventUpdated: (event: Event) => void;
};

const statusLabels: Record<EventStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
};

const statusClasses: Record<EventStatus, string> = {
  DRAFT: styles.draft,
  PUBLISHED: styles.published,
  CANCELLED: styles.cancelled,
};

export default function EventCard({
  event,
  canManage = false,
  onEventUpdated,
}: EventCardProps) {
  const startDate = new Date(event.startsAt);
  const endDate = new Date(event.endsAt);

  const isValidDate =
    !Number.isNaN(startDate.getTime()) &&
    !Number.isNaN(endDate.getTime());

  // Editing is only possible while the event has not started yet.
  const hasStarted = isValidDate && startDate.getTime() <= Date.now();
  const canEdit = canManage && isValidDate && !hasStarted;

  const formattedDate = isValidDate
    ? startDate.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Date unavailable";

  const formattedStartTime = isValidDate
    ? startDate.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const formattedEndTime = isValidDate
    ? endDate.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <article className={styles.card}>
      {/* Cover image and overlaid information */}
      <div
        className={styles.cover}
        style={{
          backgroundImage: `linear-gradient(rgba(37, 21, 28, 0.2), rgba(37, 21, 28, 0.2)), url("${event.imageUrl || "/images/eventina-logo.svg"}")`,
        }}
      >
        <div className={styles.coverOverlay}>
          <span className={styles.date}>
            {formattedDate}
          </span>

          <h2 className={styles.title}>
            {event.title}
          </h2>

          <span className={styles.time}>
            {isValidDate
              ? `${formattedStartTime} - ${formattedEndTime}`
              : ""}
          </span>
        </div>

        <span className={styles.participants}>
          ♙ {event.capacity} seats
        </span>
      </div>

      {/* Event information */}
      <div className={styles.content}>
        <div className={styles.infoRow}>
          <span className={styles.icon}>⌖</span>
          <span>{event.location || "Location to be announced"}</span>
        </div>

        <div className={styles.infoRow}>
          <span className={styles.icon}>◎</span>
          <span>{formatEventCategory(event.categorie)}</span>

          <span
            className={`${styles.status} ${statusClasses[event.status]}`}
          >
            {statusLabels[event.status]}
          </span>
        </div>

        <div className={styles.infoRow}>
          <span className={styles.icon}>◈</span>
          <span>{event.companyName?.trim() || "Eventina"}</span>
        </div>

        <div className={styles.actions}>
          <ViewEvent eventId={event.id} />

          {canEdit && (
            <EditEvent event={event} onEventUpdated={onEventUpdated} />
          )}
        </div>
      </div>
    </article>
  );
}
