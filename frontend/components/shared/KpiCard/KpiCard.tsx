import styles from "./KpiCard.module.css";

type Props = { label: string; value: number | string; hint?: string };

export default function KpiCard({ label, value, hint }: Props) {
  return (
    <article className={styles.card}>
      <span className="text-overline">{label}</span>
      <p className={`text-indicator ${styles.value}`}>{value}</p>
      {hint && <span className={styles.hint}>{hint}</span>}
    </article>
  );
}
