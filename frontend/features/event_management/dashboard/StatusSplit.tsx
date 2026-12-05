import BarList from "@/components/shared/charts/BarList/BarList";
import { toStatusItems } from "./chartData";
import type { DashboardKpis } from "./dashboard.types";
import styles from "./Dashboard.module.css";

export default function StatusSplit({ kpis }: { kpis: DashboardKpis }) {
  return (
    <section className={styles.card}>
      <h2>Status split</h2>
      <BarList
        items={toStatusItems(kpis)}
        max={kpis.total}
        ariaLabel="Registrations by status"
        emptyMessage="No registrations yet."
      />
    </section>
  );
}
