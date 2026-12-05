"use client";

import { useState } from "react";
import type { DashboardParticipant, EventPhase } from "./dashboard.types";
import { filterParticipants, type PresenceFilter } from "./participantFilters";
import ParticipantRow from "./ParticipantRow";
import styles from "./Dashboard.module.css";

type Props = { participants: DashboardParticipant[]; phase: EventPhase };

export default function ParticipantTable({ participants, phase }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PresenceFilter>("ALL");

  const cancelled = phase === "CANCELLED";
  const visible = filterParticipants(participants, search, cancelled ? "ALL" : filter);
  const emptyMessage = participants.length === 0 ? "No registrations yet." : "No participants match your search.";

  return (
    <section className={styles.card}>
      <h2>Participants</h2>
      <div className={styles.filters}>
        <input className={styles.control} type="search" aria-label="Search participants" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        {!cancelled && (
          <select className={styles.control} aria-label="Filter by presence" value={filter} onChange={(e) => setFilter(e.target.value as PresenceFilter)}>
            <option value="ALL">All participants</option>
            <option value="PRESENT">Present</option>
            <option value="NOT_PRESENT">Accepted, not present</option>
          </select>
        )}
      </div>
      {visible.length === 0 ? (
        <p className={styles.muted}>{emptyMessage}</p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Registration</th><th>Presence</th><th>Arrived at</th></tr>
            </thead>
            <tbody>
              {visible.map((participant) => (
                <ParticipantRow key={participant.registrationId} participant={participant} phase={phase} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
