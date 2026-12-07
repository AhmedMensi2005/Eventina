import styles from "./CompanyDashboard.module.css";

export default function DashboardHeader({ companyName }: { companyName: string }) {
  return (
    <header className={styles.heading}>
      <span className="text-overline">{companyName}</span>
      <h1 className={styles.title}>Company overview</h1>
      <span className={styles.muted}>Statistics of all your events, registrations, attendance and team.</span>
    </header>
  );
}
