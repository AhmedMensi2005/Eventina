import BarList from "@/components/shared/charts/BarList/BarList";
import CardHeading from "./CardHeading";
import type { TeamRoles } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

export default function TeamCard({ team }: { team: TeamRoles }) {
  const total = team.admins + team.managers + team.organizers;
  const caption = total === 0 ? "No members yet" : `${total} ${total === 1 ? "member" : "members"} by role`;

  return (
    <section className={styles.card}>
      <CardHeading title="Team" caption={caption} />
      <BarList
        items={[
          { id: "admins", label: "Admin", value: team.admins },
          { id: "managers", label: "Manager", value: team.managers },
          { id: "organizers", label: "Organiser", value: team.organizers },
        ]}
        ariaLabel="Team members by role"
        emptyMessage=""
        color="var(--color-accent)"
        compact
      />
    </section>
  );
}
