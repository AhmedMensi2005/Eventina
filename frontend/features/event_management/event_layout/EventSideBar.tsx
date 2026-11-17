
import styles from "./EventSideBar.module.css";

const event = {
  date: "Tuesday, 17 November",
  hours: "18:00 – 20:30",
  location: "Main Hall",
  participants: "85 / 120",
};

const organizer = {
  name: "The Eventina Team",
  category: "Community & Events",
  initials: "E",
  description: "Open conversations, lasting connections.",
};

export default function EventSideBar() {
  return (
    <aside className={styles.sidebar}>
      <section className={styles.eventDetails}>
        <h2 className={styles.title}>Event Details</h2>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Date</span>
          <span className={styles.detailValue}>{event.date}</span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Hours</span>
          <span className={styles.detailValue}>{event.hours}</span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Location</span>
          <span className={styles.detailValue}>{event.location}</span>
        </div>

        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Participants</span>
          <span className={styles.detailValue}>{event.participants}</span>
        </div>
      </section>

      <section className={styles.organizerCard}>
        <h2 className={styles.title}>Organized by</h2>

        <div className={styles.organizer}>
          <div className={styles.avatar}>
            {organizer.initials}
          </div>

          <div className={styles.organizerInfo}>
            <h3 className={styles.organizerName}>
              {organizer.name}
            </h3>

            <span className={styles.organizerCategory}>
              {organizer.category}
            </span>
          </div>
        </div>

        <p className={styles.description}>
          {organizer.description}
        </p>
      </section>
    </aside>
  );
}
