
import styles from "./ContextObjectives.module.css";

type Objective = {
  title: string;
  description: string;
};

type ContextObjectivesProps = {
  title?: string;
  objectives?: Objective[];
};

const defaultObjectives: Objective[] = [
  {
    title: "Se rencontrer",
    description:
      "Faire connaissance avec les membres de la communauté.",
  },
  {
    title: "S’inspirer",
    description:
      "Partager ses expériences et découvrir d’autres regards.",
  },
  {
    title: "Construire des liens",
    description:
      "Identifier des envies communes pour la suite.",
  },
];

export default function ContextObjectives({
  title = "Trois objectifs pour cette soirée",
  objectives = defaultObjectives,
}: ContextObjectivesProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>

      <div className={styles.objectives}>
        {objectives.map((objective, index) => (
          <article
            className={styles.objective}
            key={`${index}-${objective.title}`}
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
