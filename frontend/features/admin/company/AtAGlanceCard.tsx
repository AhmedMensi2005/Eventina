import Link from "next/link";
import { toGlanceStats } from "./companyProfileData";
import type { CompanyProfileData } from "./companyProfile.types";
import styles from "./CompanyProfile.module.css";

export default function AtAGlanceCard({ profile }: { profile: CompanyProfileData }) {
  return (
    <section className={`${styles.card} ${styles.glance}`}>
      <h2>At a glance</h2>
      <ul className={styles.stats}>
        {toGlanceStats(profile).map((stat) => (
          <li key={stat.label} className={styles.stat}>
            <span className={styles.figure}>{stat.value}</span>
            <span className={styles.muted}>{stat.label}</span>
          </li>
        ))}
      </ul>
      <Link href="/admin" className={styles.link}>Open the company dashboard →</Link>
    </section>
  );
}
