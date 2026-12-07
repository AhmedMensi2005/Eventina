"use client";

import { formatTime } from "@/features/event_management/dashboard/formatDateTime";
import { useCompanyDashboard } from "./useCompanyDashboard";
import DashboardHeader from "./DashboardHeader";
import NextEventBanner from "./NextEventBanner";
import CompanyKpiGrid from "./CompanyKpiGrid";
import RegistrationsCard from "./RegistrationsCard";
import EventStatusCard from "./EventStatusCard";
import AttendanceCard from "./AttendanceCard";
import TopEventsCard from "./TopEventsCard";
import WeekdayCard from "./WeekdayCard";
import CategoryCard from "./CategoryCard";
import TeamCard from "./TeamCard";
import EventsTable from "./EventsTable";
import styles from "./CompanyDashboard.module.css";

export default function CompanyDashboard() {
  const { data, error, retry } = useCompanyDashboard();

  if (!data) {
    return (
      <div className={styles.page}>
        {error ? (
          <div className={styles.card} role="alert">
            <p>{error}</p>
            <button type="button" className={styles.control} onClick={retry}>Try again</button>
          </div>
        ) : (
          <p role="status">Loading dashboard...</p>
        )}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {error && (
        <p className={styles.warning} role="alert">
          {error} Showing the figures from {formatTime(data.generatedAt)}.
        </p>
      )}
      <DashboardHeader companyName={data.companyName} />
      <NextEventBanner event={data.nextEvent} now={data.generatedAt} />
      <CompanyKpiGrid kpis={data.kpis} />
      <div className={styles.row}>
        <RegistrationsCard series={data.registrationsOverTime} total={data.kpis.registrations} />
        <EventStatusCard events={data.events} />
      </div>
      <div className={styles.row}>
        <AttendanceCard events={data.events} />
        <TopEventsCard events={data.events} />
      </div>
      <div className={styles.row}>
        <WeekdayCard counts={data.registrationsByWeekday} />
        <CategoryCard categories={data.categories} />
        <TeamCard team={data.team} />
      </div>
      <EventsTable events={data.events} />
      <p className={styles.muted}>Updated at {formatTime(data.generatedAt)} (Tunisia time). Refreshes every 15 seconds.</p>
    </div>
  );
}
