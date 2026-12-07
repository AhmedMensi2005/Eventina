"use client";

import { useState } from "react";
import LineChart from "@/components/shared/charts/LineChart/LineChart";
import CardHeading from "./CardHeading";
import { toRegistrationPoints } from "./companyDashboardData";
import type { CompanyRange, CompanyRegistrationsOverTime } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

type Props = { series: CompanyRegistrationsOverTime; total: number };

const ranges: Record<CompanyRange, { option: string; caption: string }> = {
  last7Days: { option: "Last 7 days", caption: "Registrations per day, last 7 days" },
  last30Days: { option: "Last 30 days", caption: "Registrations per day, last 30 days" },
  last12Months: { option: "Last 12 months", caption: "Registrations per month, last 12 months" },
};

export default function RegistrationsCard({ series, total }: Props) {
  const [range, setRange] = useState<CompanyRange>("last30Days");

  return (
    <section className={`${styles.card} ${styles.wide}`}>
      <div className={styles.cardHeader}>
        <CardHeading title="Registrations over time" caption={ranges[range].caption} />
        <select className={styles.control} aria-label="Choose the period" value={range} onChange={(e) => setRange(e.target.value as CompanyRange)}>
          {Object.entries(ranges).map(([value, { option }]) => <option key={value} value={value}>{option}</option>)}
        </select>
      </div>
      <LineChart
        data={toRegistrationPoints(series[range], range)}
        ariaLabel={ranges[range].caption}
        emptyMessage={total === 0 ? "No registrations yet" : "No registrations in this period"}
        labelHeading={range === "last12Months" ? "Month" : "Day"}
        valueHeading="Registrations"
      />
    </section>
  );
}
