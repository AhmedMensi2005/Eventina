import KpiCard from "@/components/shared/KpiCard/KpiCard";
import type { DashboardKpis } from "./dashboard.types";
import styles from "./Dashboard.module.css";

type Props = { kpis: DashboardKpis; eventDayCount: number };

export default function KpiGrid({ kpis, eventDayCount }: Props) {
  const sessionsHint = kpis.sessionsCount === 0
    ? "none scheduled"
    : `across ${eventDayCount} ${eventDayCount === 1 ? "day" : "days"}`;

  return (
    <div className={styles.kpiGrid}>
      <KpiCard label="Registrations" value={kpis.total} hint="all requests" />
      <KpiCard label="Confirmed" value={kpis.confirmed} hint="QR ticket issued" />
      <KpiCard label="Sessions" value={kpis.sessionsCount} hint={sessionsHint} />
      <KpiCard label="Seats left" value={kpis.remainingSeats} hint={`${kpis.fillRate}% filled`} />
    </div>
  );
}
