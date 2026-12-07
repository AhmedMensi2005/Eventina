import Link from "next/link";
import BarList from "@/components/shared/charts/BarList/BarList";
import { inactiveNote, toRoleBars } from "./companyProfileData";
import type { TeamRoles } from "../dashboard/companyDashboard.types";
import styles from "./CompanyProfile.module.css";

type Props = { team: TeamRoles; inactiveMembers: number };

export default function TeamRolesCard({ team, inactiveMembers }: Props) {
  const note = inactiveNote(inactiveMembers);

  return (
    <section className={`${styles.card} ${styles.team}`}>
      <div className={styles.cardHeader}>
        <h2>Team</h2>
        <Link href="/admin/team" className={styles.link}>Manage team →</Link>
      </div>
      <BarList items={toRoleBars(team)} ariaLabel="Team members by role" emptyMessage="" color="var(--color-accent)" compact />
      {note && <span className={styles.muted}>{note}</span>}
    </section>
  );
}
