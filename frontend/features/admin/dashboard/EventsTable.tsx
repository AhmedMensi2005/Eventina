"use client";

import { useState } from "react";
import { filterByState, type StateFilter } from "./companyDashboardData";
import type { CompanyEvent } from "./companyDashboard.types";
import { EVENT_STATES } from "./eventStates";
import EventRow from "./EventRow";
import styles from "./CompanyDashboard.module.css";

export default function EventsTable({ events }: { events: CompanyEvent[] }) {
  const [filter, setFilter] = useState<StateFilter>("ALL");
  const shown = filterByState(events, filter);

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <h2>All events</h2>
        <select className={styles.control} aria-label="Filter events by status" value={filter} onChange={(e) => setFilter(e.target.value as StateFilter)}>
          <option value="ALL">All statuses</option>
          {EVENT_STATES.map((state) => <option key={state.id} value={state.id}>{state.label}</option>)}
        </select>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {["Event", "Date", "Status", "Registrations", "Attendance"].map((heading) => (
                <th key={heading} scope="col" className="text-overline">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((event) => <EventRow key={event.id} event={event} />)}
          </tbody>
        </table>
      </div>
      {shown.length === 0 && <span className={styles.muted}>No events yet. Created events will appear here.</span>}
    </section>
  );
}
