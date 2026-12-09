import styles from "./EventSideBar.module.css";

const organizer = {
  name: "The Eventina Team",
  category: "Community & Events",
  initials: "E",
  description: "Open conversations, lasting connections.",
};

export default function EventSideBar() {
  return (
    <aside className={styles.sidebar}>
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
