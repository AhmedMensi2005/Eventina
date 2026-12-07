import GroupedBarChart from "@/components/shared/charts/GroupedBarChart/GroupedBarChart";
import CardHeading from "./CardHeading";
import { toAttendanceGroups } from "./companyDashboardData";
import type { CompanyEvent } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

export default function AttendanceCard({ events }: { events: CompanyEvent[] }) {
  return (
    <section className={`${styles.card} ${styles.half}`}>
      <CardHeading title="Attendance per event" caption="Accepted participants against people who really came, last 5 events" />
      <GroupedBarChart
        groups={toAttendanceGroups(events)}
        series={[
          { label: "Registered", color: "var(--color-accent)" },
          { label: "Present", color: "var(--color-primary)" },
        ]}
        ariaLabel="Accepted and present participants per event"
        labelHeading="Event"
        minGroups={5}
      />
    </section>
  );
}
