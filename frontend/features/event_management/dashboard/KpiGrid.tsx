import KpiCard from "@/components/shared/KpiCard/KpiCard";
import type { DashboardKpis } from "./dashboard.types";
import styles from "./Dashboard.module.css";

export default function KpiGrid({ kpis }: { kpis: DashboardKpis }) {
  return (
    <div className={styles.kpiGrid}>
      <KpiCard label="Registrations" value={kpis.total} hint="all requests" />
      <KpiCard label="Accepted" value={kpis.confirmed} hint={`${kpis.fillRate}% of ${kpis.capacity} seats`} />
      <KpiCard label="Pending" value={kpis.pending} hint="awaiting decision" />
      <KpiCard label="Seats left" value={kpis.remainingSeats} hint={`capacity ${kpis.capacity}`} />
    </div>
  );
}
