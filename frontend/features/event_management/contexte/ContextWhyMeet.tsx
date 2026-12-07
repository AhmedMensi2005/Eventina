
import styles from "./ContextWhyMeet.module.css";

type ContextWhyMeetProps = {
  title?: string;
  description: string | null;
};

export default function ContextWhyMeet({
  title = "Pourquoi nous réunir ?",
  description,
}: ContextWhyMeetProps) {
  if (!description?.trim()) return null;

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
    </section>
  );
}
