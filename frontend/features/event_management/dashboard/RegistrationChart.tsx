import LineChart from "@/components/shared/charts/LineChart/LineChart";
import { toRegistrationPoints } from "./chartData";
import type { DayCount } from "./dashboard.types";
import styles from "./Dashboard.module.css";

export default function RegistrationChart({ days }: { days: DayCount[] }) {
  return (
    <section className={styles.card}>
      <h2>Registrations over time</h2>
      <LineChart
        data={toRegistrationPoints(days)}
        ariaLabel="Total registrations per day"
        emptyMessage="No registrations yet."
        labelHeading="Day"
        valueHeading="Total registrations"
      />
    </section>
  );
}
