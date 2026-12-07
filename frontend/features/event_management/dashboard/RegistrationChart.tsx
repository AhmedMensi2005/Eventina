"use client";

import { useState } from "react";
import LineChart from "@/components/shared/charts/LineChart/LineChart";
import { toRegistrationPoints } from "./chartData";
import type { RegistrationRange, RegistrationsOverTime } from "./dashboard.types";
import RangeButtons from "./RangeButtons";
import styles from "./Dashboard.module.css";

type Props = { series: RegistrationsOverTime; total: number };

const captions: Record<RegistrationRange, string> = {
  lastDay: "Last 24 hours, by hour",
  last7Days: "Last 7 days, by day",
  lastMonth: "Last 30 days, by day",
};

export default function RegistrationChart({ series, total }: Props) {
  const [range, setRange] = useState<RegistrationRange>("last7Days");

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.heading}>
          <h2>Registrations over time</h2>
          <span className={styles.muted}>{captions[range]}</span>
        </div>
        <RangeButtons value={range} onChange={setRange} />
      </div>
      <LineChart
        data={toRegistrationPoints(series[range], range)}
        ariaLabel={`Registrations received. ${captions[range]}`}
        emptyMessage={total === 0 ? "No registrations yet" : "No registrations in this period"}
        labelHeading={range === "lastDay" ? "Hour" : "Day"}
        valueHeading="Registrations"
      />
    </section>
  );
}
