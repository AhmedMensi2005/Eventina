"use client";

import { useState } from "react";
import BarList from "@/components/shared/charts/BarList/BarList";
import CardHeading from "./CardHeading";
import { rankEvents, type RankingOrder } from "./companyDashboardData";
import type { CompanyEvent } from "./companyDashboard.types";
import styles from "./CompanyDashboard.module.css";

const titles: Record<RankingOrder, string> = {
  MOST: "Most registered events",
  LEAST: "Least registered events",
};

export default function TopEventsCard({ events }: { events: CompanyEvent[] }) {
  const [order, setOrder] = useState<RankingOrder>("MOST");

  return (
    <section className={`${styles.card} ${styles.half}`}>
      <CardHeading title={titles[order]} caption="Registrations per event, 5 shown" />
      <div>
        <select className={styles.control} aria-label="Most or least registered events" value={order} onChange={(e) => setOrder(e.target.value as RankingOrder)}>
          {Object.entries(titles).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
        </select>
      </div>
      <BarList items={rankEvents(events, order)} ariaLabel={titles[order]} emptyMessage="" minRows={5} />
    </section>
  );
}
