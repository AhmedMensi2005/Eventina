"use client";

import { useState } from "react";
import BarList from "@/components/shared/charts/BarList/BarList";
import { toSessionBars } from "./chartData";
import type { DashboardSession } from "./dashboard.types";
import { getDayNumbers, resolveDay, selectSessions, SESSION_ROWS, type DayFilter, type SessionOrder } from "./sessionFilters";
import styles from "./Dashboard.module.css";

type Props = { sessions: DashboardSession[]; eventDayCount: number };

export default function SessionChart({ sessions, eventDayCount }: Props) {
  const [order, setOrder] = useState<SessionOrder>("LONGEST");
  const [chosenDay, setDay] = useState<DayFilter>("ALL");

  const day = resolveDay(chosenDay, eventDayCount);
  const title = `${order === "LONGEST" ? "Longest" : "Shortest"} ${SESSION_ROWS} sessions`;
  const emptyMessage = sessions.length === 0
    ? "No sessions yet. They will appear here once the schedule is filled."
    : "No sessions on this day.";

  return (
    <section className={`${styles.card} ${styles.sessionCard}`}>
      <div className={styles.heading}>
        <h2>{title}</h2>
        <span className={styles.muted}>Session duration in minutes, sorted</span>
      </div>
      <div className={styles.filters}>
        <select className={styles.control} aria-label="Show longest or shortest sessions" value={order} onChange={(e) => setOrder(e.target.value as SessionOrder)}>
          <option value="LONGEST">Longest {SESSION_ROWS} sessions</option>
          <option value="SHORTEST">Shortest {SESSION_ROWS} sessions</option>
        </select>
        <select className={styles.control} aria-label="Filter sessions by day" value={day} onChange={(e) => setDay(e.target.value === "ALL" ? "ALL" : Number(e.target.value))}>
          <option value="ALL">Whole event</option>
          {getDayNumbers(eventDayCount).map((number) => (
            <option key={number} value={number}>Day {number}</option>
          ))}
        </select>
      </div>
      <BarList
        items={toSessionBars(selectSessions(sessions, order, day))}
        minRows={SESSION_ROWS}
        ariaLabel={title}
        emptyMessage={emptyMessage}
        formatValue={(minutes) => `${minutes} min`}
      />
    </section>
  );
}
