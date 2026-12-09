import { categoryLabel } from "./companyCategories";
import { avatarLetter, countLabel } from "./companyProfileData";
import type { CompanyProfileData } from "./companyProfile.types";
import styles from "./CompanyProfile.module.css";

type Props = { profile: CompanyProfileData; onEdit: () => void };

export default function CompanyHeader({ profile, onEdit }: Props) {
  return (
    <header className={`${styles.card} ${styles.hero}`}>
      <span className={styles.letter} aria-hidden="true">{avatarLetter(profile.name)}</span>
      <div className={styles.identity}>
        <h1 className={styles.title}>{profile.name}</h1>
        <span className={styles.muted}>{profile.email ?? "No contact email"}</span>
        <div className={styles.pills}>
          <span className={styles.pill}>{countLabel(profile.events, "event")}</span>
          <span className={styles.pill}>{countLabel(profile.teamMembers, "team member")}</span>
          {categoryLabel(profile.category) && <span className={styles.pill}>{categoryLabel(profile.category)}</span>}
        </div>
      </div>
      {profile.canEdit && (
        <button type="button" className={styles.button} onClick={onEdit}>Edit company</button>
      )}
    </header>
  );
}
