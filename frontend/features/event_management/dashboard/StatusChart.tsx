"use client";

import { useState } from "react";
import DonutChart from "@/components/shared/charts/DonutChart/DonutChart";
import { toStatusSegments, type StatusDisplay } from "./chartData";
import type { RegistrationsByStatus } from "./dashboard.types";
import styles from "./Dashboard.module.css";

type Props = { byStatus: RegistrationsByStatus; total: number };

export default function StatusChart({ byStatus, total }: Props) {
  const [display, setDisplay] = useState<StatusDisplay>("PERCENTAGE");
  const segments = toStatusSegments(byStatus, display);

  return (
    <section className={`${styles.card} ${styles.statusCard}`}>
      <div className={styles.heading}>
        <h2>Registration status</h2>
        <span className={styles.muted}>Accepted, pending and refused</span>
      </div>
      <div className={styles.filters}>
        <select className={styles.control} aria-label="Show percentages or numbers" value={display} onChange={(e) => setDisplay(e.target.value as StatusDisplay)}>
          <option value="PERCENTAGE">Percentage</option>
          <option value="NUMBERS">Numbers</option>
        </select>
      </div>
      <DonutChart
        segments={segments}
        ariaLabel={segments.map((segment) => `${segment.label} ${segment.displayValue}`).join(", ")}
        centerValue={String(total)}
        centerLabel="registrations"
      />
    </section>
  );
}
