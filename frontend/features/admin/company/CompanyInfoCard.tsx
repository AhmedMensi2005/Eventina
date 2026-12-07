import AdministratorList from "./AdministratorList";
import type { CompanyProfileData } from "./companyProfile.types";
import styles from "./CompanyProfile.module.css";

export default function CompanyInfoCard({ profile }: { profile: CompanyProfileData }) {
  return (
    <section className={`${styles.card} ${styles.info}`}>
      <h2>Company information</h2>
      <dl className={styles.details}>
        <div className={styles.line}><dt>Company name</dt><dd>{profile.name}</dd></div>
        <div className={styles.line}><dt>Contact email</dt><dd>{profile.email ?? "No contact email"}</dd></div>
        <div className={styles.line}><dt>Events organised</dt><dd>{profile.events}</dd></div>
        <div className={styles.line}><dt>Team members</dt><dd>{profile.teamMembers}</dd></div>
      </dl>
      <AdministratorList administrators={profile.administrators} />
    </section>
  );
}
