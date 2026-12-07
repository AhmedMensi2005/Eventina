import ColumnChart from "@/components/shared/charts/ColumnChart/ColumnChart";
import CardHeading from "./CardHeading";
import styles from "./CompanyDashboard.module.css";

// The backend sends seven counts, Monday first.
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function WeekdayCard({ counts }: { counts: number[] }) {
  return (
    <section className={styles.card}>
      <CardHeading title="When people register" caption="Registrations by day of the week" />
      <ColumnChart
        items={days.map((day, index) => ({ id: day, label: day, value: counts[index] ?? 0 }))}
        ariaLabel="Registrations by day of the week"
      />
    </section>
  );
}
