
import styles from "./ContextIntroduction.module.css";

type ContextIntroductionProps = {
  subtitle?: string;
  title?: string;
  description: string;
};

export default function ContextIntroduction({
  subtitle = "LE SENS DE CETTE RENCONTRE",
  title = "Faire communauté, tout simplement",
  description,
}: ContextIntroductionProps) {
  return (
    <section className={styles.card}>
      <p className={styles.subtitle}>{subtitle}</p>

      <h2 className={styles.title}>{title}</h2>

      <p className={styles.description}>{description}</p>
    </section>
  );
}
