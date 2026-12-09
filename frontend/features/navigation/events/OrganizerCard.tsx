"use client";

import Link from "next/link";
import CompanyLogo from "@/features/navigation/company/CompanyLogo";
import { useEventDetails } from "./EventDetailsProvider";
import { useOrganizer } from "./useOrganizer";
import styles from "./EventPage.module.css";

export default function OrganizerCard() {
  const { event } = useEventDetails();
  const { company } = useOrganizer(event?.companyId);

  if (!company) return null;

  return (
    <section className={styles.card}>
      <span className={styles.sub}>Organized by</span>
      <Link href={`/company/${company.id}`} className={styles.org} aria-label={`${company.name}, view organization`}>
        <CompanyLogo id={company.id} name={company.name} logoUrl={company.logoUrl} />
        <span className={styles.orgText}>
          <span className={styles.orgName}>{company.name}</span>
          <span className={styles.orgLink}>View organization →</span>
        </span>
      </Link>
    </section>
  );
}
