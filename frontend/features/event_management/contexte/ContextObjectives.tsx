
import type { EventObjective } from "@/types/event";
import styles from "./ContextObjectives.module.css";

type ContextObjectivesProps = {
  title?: string;
  objectives: EventObjective[] | null;
};

export default function ContextObjectives({
  title = "Les objectifs de cette rencontre",
  objectives,
}: ContextObjectivesProps) {
  // Protection contre une réponse API qui n'est pas un tableau.
  const safeObjectives = Array.isArray(objectives)
    ? objectives
    : [];

  const visibleObjectives = safeObjectives.filter(
    (objective) =>
      objective &&
      typeof objective.title === "string" &&
      objective.title.trim() &&
      typeof objective.description === "string" &&
      objective.description.trim()
  );

  if (visibleObjectives.length === 0) {
    return null;
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>

      <div className={styles.objectives}>
        {visibleObjectives.map((objective, index) => (
          <article
            className={styles.objective}
            key={objective.id ?? `${objective.title}-${index}`}
          >
            <span className={styles.number}>
              {String(index + 1).padStart(2, "0")}
            </span>

            <h3 className={styles.objectiveTitle}>
              {objective.title}
            </h3>

            <p className={styles.description}>
              {objective.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
