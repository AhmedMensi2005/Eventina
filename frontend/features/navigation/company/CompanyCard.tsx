import Link from "next/link";
import { categoryLabel } from "@/features/admin/company/companyCategories";
import type { PublicCompany } from "@/services/company-directory.service";
import { bannerTone, eventsLabel, type CompanyEventStats } from "./companyCardData";
import CompanyLogo from "./CompanyLogo";
import styles from "./CompanyCard.module.css";

type Props = { company: PublicCompany; stats?: CompanyEventStats };

const BANNERS = [styles.banner0, styles.banner1, styles.banner2];

export default function CompanyCard({ company, stats }: Props) {
  return (
    <Link href={`/company/${company.id}`} className={styles.card} aria-label={`${company.name}, voir le profil`}>
      <div className={`${styles.banner} ${BANNERS[bannerTone(company.id, company.name)]}`} aria-hidden="true">
        <span className={styles.circleLarge} />
        <span className={styles.circleSmall} />
      </div>
      <div className={styles.body}>
        <div className={styles.identity}>
          <CompanyLogo id={company.id} name={company.name} logoUrl={company.logoUrl} />
          {categoryLabel(company.category) && <span className={styles.pill}>{categoryLabel(company.category)}</span>}
        </div>
        <h3 className={styles.name}>{company.name}</h3>
        <div className={styles.footer}>
          <span className={styles.count}>{eventsLabel(stats?.count ?? 0)}</span>
          <span className={styles.go}>
            Voir le profil
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
