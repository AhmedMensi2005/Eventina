"use client";

import { useParams } from "next/navigation";
import { useEventDashboard } from "./useEventDashboard";
import { formatTime } from "./formatDateTime";
import EventNotice from "./EventNotice";
import CheckInCounter from "./CheckInCounter";
import KpiGrid from "./KpiGrid";
import SessionChart from "./SessionChart";
import StatusChart from "./StatusChart";
import RegistrationChart from "./RegistrationChart";
import ParticipantTable from "./ParticipantTable";
import styles from "./Dashboard.module.css";

export default function EventDashboard() {
  const { id } = useParams<{ id: string }>();
  const { data, eventStatus, error, retry } = useEventDashboard(Number(id));

  if (!data || !eventStatus) {
    if (!error) return <p role="status">Loading dashboard...</p>;
    return (
      <div className={styles.card} role="alert">
        <p>{error}</p>
        <button type="button" className={styles.control} onClick={retry}>Try again</button>
      </div>
    );
  }

  return (
    // The key resets the chart filters when another event is opened.
    <div key={data.eventId} className={styles.dashboard}>
      {error && (
        <p className={styles.warning} role="alert">
          {error} Showing the figures from {formatTime(data.generatedAt)}.
        </p>
      )}
      <EventNotice phase={data.phase} eventStatus={eventStatus} />
      {data.phase !== "CANCELLED" && <CheckInCounter phase={data.phase} kpis={data.kpis} />}
      <KpiGrid kpis={data.kpis} eventDayCount={data.eventDayCount} />
      <div className={styles.charts}>
        {data.phase !== "CANCELLED" && <SessionChart sessions={data.sessions} eventDayCount={data.eventDayCount} />}
        <StatusChart byStatus={data.registrationsByStatus} total={data.kpis.total} />
      </div>
      <RegistrationChart series={data.registrationsOverTime} total={data.kpis.total} />
      <ParticipantTable participants={data.participants} phase={data.phase} />
      <p className={styles.muted}>Updated at {formatTime(data.generatedAt)} (Tunisia time). Refreshes every 15 seconds.</p>
    </div>
  );
}
