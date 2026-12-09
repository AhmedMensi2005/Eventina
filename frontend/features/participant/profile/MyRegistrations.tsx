"use client";

import Link from "next/link";
import { useState } from "react";
import type { MyRegistration } from "@/types/registration";
import { STATUS_FILTERS, filterByStatus, type StatusFilter } from "../registrations/registrationStatus";
import { countLabel, emptyCopy } from "./participantProfileData";
import RegistrationRow from "./RegistrationRow";
import shared from "../../admin/company/CompanyProfile.module.css";
import styles from "./ParticipantProfile.module.css";

type Props = { registrations: MyRegistration[] | null; failed: boolean; onRetry: () => void };

export default function MyRegistrations({ registrations, failed, onRetry }: Props) {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const shown = registrations ? filterByStatus(registrations, filter) : [];
  const copy = emptyCopy(registrations?.length ?? 0, filter);

  return (
    <section className={shared.card} aria-labelledby="my-registrations-title">
      <div className={shared.cardHeader}>
        <div className={shared.heading}>
          <h2 id="my-registrations-title">My registrations</h2>
          <span className={shared.muted}>{registrations ? countLabel(shown.length) : "Loading..."}</span>
        </div>
        <label className={styles.filter}>
          Status
          <select className={styles.select} value={filter} onChange={(event) => setFilter(event.target.value as StatusFilter)}>
            {STATUS_FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>

      {failed && !registrations && (
        <div role="alert" className={styles.empty}>
          <span className={shared.muted}>Unable to load your registrations.</span>
          <button type="button" className={shared.button} onClick={onRetry}>Try again</button>
        </div>
      )}

      {shown.length > 0 && (
        <div className={styles.list}>
          {shown.map((registration) => <RegistrationRow key={registration.id} registration={registration} />)}
        </div>
      )}

      {registrations && shown.length === 0 && (
        <div className={styles.empty}>
          <span className={styles.emptyTitle}>{copy.title}</span>
          <span className={shared.muted}>{copy.hint}</span>
          <Link href="/events" className={styles.discover}>Discover events</Link>
        </div>
      )}
    </section>
  );
}
