
import styles from "./EventSideBar.module.css";

const organizer = {
  name: "L'équipe Eventina",
  category: "Communauté & rencontres",
  initials: "E",
  description: "Des échanges ouverts, des liens durables.",
};

export default function EventSideBar() {
  return (
    <aside className={styles.sidebar}>
      <h2 className={styles.title}>Organisé par</h2>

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
    </aside>
  );
}
