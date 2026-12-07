import Link from "next/link";
import type { UserProfileData } from "./userProfile.types";
import { toActivity } from "./userProfileData";
import shared from "../company/CompanyProfile.module.css";
import styles from "./UserProfile.module.css";

export default function ActivityCard({ profile }: { profile: UserProfileData }) {
  const activity = toActivity(profile);

  return (
    <section className={`${shared.card} ${styles.activity}`}>
      <div className={styles.summary}>
        <span className={shared.figure}>{activity.count}</span>
        <div className={shared.stack}>
          <h2>{activity.title}</h2>
          <span className={shared.muted}>{activity.hint}</span>
        </div>
      </div>
      <Link href="/admin/events" className={styles.link}>See events →</Link>
    </section>
  );
}
