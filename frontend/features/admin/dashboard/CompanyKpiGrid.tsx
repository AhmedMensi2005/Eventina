import KpiCard from "@/components/shared/KpiCard/KpiCard";
import type { CompanyKpis } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

export default function CompanyKpiGrid({ kpis }: { kpis: CompanyKpis }) {
  return (
    <div className={styles.kpiGrid}>
      <KpiCard
        label="Events"
        value={kpis.events}
        hint={kpis.events > 0 ? `${kpis.liveEvents} live, ${kpis.upcomingEvents} upcoming` : "none created yet"}
      />
      <KpiCard label="Registrations" value={kpis.registrations} hint="all events together" />
      <KpiCard
        label="Attendance rate"
        value={kpis.attendanceRate === null ? "—" : `${kpis.attendanceRate}%`}
        hint="of accepted participants"
      />
      <KpiCard label="Fill rate" value={`${kpis.fillRate}%`} hint="of the available seats" />
      <KpiCard
        label="Team members"
        value={kpis.teamMembers}
        hint={kpis.teamMembers > 0 ? `${kpis.membersAddedThisMonth} added this month` : "invite your team"}
      />
    </div>
  );
}
