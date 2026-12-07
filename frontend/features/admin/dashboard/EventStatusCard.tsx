"use client";

import { useState } from "react";
import DonutChart from "@/components/shared/charts/DonutChart/DonutChart";
import CardHeading from "./CardHeading";
import { toStateSegments, type StatusDisplay } from "./companyDashboardData";
import type { CompanyEvent } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

export default function EventStatusCard({ events }: { events: CompanyEvent[] }) {
  const [display, setDisplay] = useState<StatusDisplay>("PERCENTAGE");
  const segments = toStateSegments(events, display);

  return (
    <section className={styles.card}>
      <CardHeading title="Events by status" caption="All events of the company" />
      <div>
        <select className={styles.control} aria-label="Show percentages or numbers" value={display} onChange={(e) => setDisplay(e.target.value as StatusDisplay)}>
          <option value="PERCENTAGE">Percentage</option>
          <option value="NUMBERS">Numbers</option>
        </select>
      </div>
      <DonutChart
        segments={segments}
        ariaLabel={segments.map((segment) => `${segment.label} ${segment.value}`).join(", ")}
        centerValue={String(events.length)}
        centerLabel="events"
        swatchBorder
      />
    </section>
  );
}
