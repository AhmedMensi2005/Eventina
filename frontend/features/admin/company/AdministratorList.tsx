import { initials } from "./companyProfileData";
import type { Administrator } from "./companyProfile.types";
import styles from "./CompanyProfile.module.css";

export default function AdministratorList({ administrators }: { administrators: Administrator[] }) {
  return (
    <div className={styles.group}>
      <h3 className="text-overline">Administrators</h3>
      <ul className={styles.people}>
        {administrators.map((admin) => (
          <li key={admin.id} className={styles.person}>
            <span className={styles.initials} aria-hidden="true">{initials(admin)}</span>
            <span className={styles.stack}>
              <strong>{admin.firstName} {admin.lastName}</strong>
              <span className={styles.muted}>{admin.email}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
