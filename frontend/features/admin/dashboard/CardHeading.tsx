import styles from "./CompanyDashboard.module.css";

type Props = { title: string; caption: string };

export default function CardHeading({ title, caption }: Props) {
  return (
    <div className={styles.heading}>
      <h2>{title}</h2>
      <span className={styles.muted}>{caption}</span>
    </div>
  );
}
