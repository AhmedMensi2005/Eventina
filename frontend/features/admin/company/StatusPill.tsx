import styles from "./CompanyProfile.module.css";

export default function StatusPill({ color, label }: { color: string; label: string }) {
  return (
    <span className={styles.pill}>
      <span className={styles.dot} style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}
