
"use client";

import { useMemo, useState } from "react";
import {
  mockParticipants,
  type Participant,
  type ParticipantStatus,
} from "@/features/event_management/participants/participantsData";

import styles from "./page.module.css";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState(mockParticipants);
  const [selectedParticipant, setSelectedParticipant] =
    useState<Participant | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | ParticipantStatus>("ALL");

  const filteredParticipants = useMemo(() => {
    return participants.filter((participant) => {
      const fullName =
        `${participant.firstName} ${participant.lastName}`.toLowerCase();

      const matchesSearch =
        fullName.includes(search.toLowerCase()) ||
        participant.email.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "ALL" || participant.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [participants, search, filter]);

  const updateStatus = (id: number, status: ParticipantStatus) => {
    setParticipants((previous) =>
      previous.map((participant) =>
        participant.id === id ? { ...participant, status } : participant
      )
    );

    setSelectedParticipant((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const countByStatus = (status: ParticipantStatus) =>
    participants.filter((participant) => participant.status === status).length;

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>EVENT MANAGEMENT</p>
          <h1>Participants</h1>
          <p className={styles.subtitle}>
            Review registration requests and manage your participants.
          </p>
        </div>
      </header>

      <section className={styles.stats}>
        <article className={styles.statCard}>
          <span>Total participants</span>
          <strong>{participants.length}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Pending</span>
          <strong>{countByStatus("PENDING")}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Accepted</span>
          <strong>{countByStatus("ACCEPTED")}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Declined</span>
          <strong>{countByStatus("DECLINED")}</strong>
        </article>
      </section>

      <section className={styles.content}>
        <div className={styles.toolbar}>
          <input
            className={styles.search}
            type="search"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className={styles.filter}
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as "ALL" | ParticipantStatus)
            }
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="DECLINED">Declined</option>
          </select>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Participant</th>
                <th>Email</th>
                <th>Registration date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredParticipants.map((participant) => (
                <tr key={participant.id}>
                  <td>
                    <strong>
                      {participant.firstName} {participant.lastName}
                    </strong>
                  </td>
                  <td>{participant.email}</td>
                  <td>{participant.registeredAt}</td>
                  <td>
                    <span
                      className={`${styles.status} ${styles[participant.status.toLowerCase()]}`}
                    >
                      {participant.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className={styles.viewButton}
                      onClick={() => setSelectedParticipant(participant)}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}

              {filteredParticipants.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    No participants found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedParticipant && (
        <div
          className={styles.overlay}
          onClick={() => setSelectedParticipant(null)}
        >
          <aside
            className={styles.panel}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>REGISTRATION DETAILS</p>
                <h2>
                  {selectedParticipant.firstName}{" "}
                  {selectedParticipant.lastName}
                </h2>
                <p>{selectedParticipant.email}</p>
              </div>

              <button
                className={styles.closeButton}
                onClick={() => setSelectedParticipant(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className={styles.panelBody}>
              <div className={styles.detailRow}>
                <span>Registration date</span>
                <strong>{selectedParticipant.registeredAt}</strong>
              </div>

              <div className={styles.detailRow}>
                <span>Status</span>
                <strong>{selectedParticipant.status}</strong>
              </div>

              <h3>Submitted answers</h3>

              {selectedParticipant.answers.map((answer) => (
                <div className={styles.answer} key={answer.questionId}>
                  <p>{answer.question}</p>
                  <strong>
                    {Array.isArray(answer.content)
                      ? answer.content.join(", ")
                      : answer.content}
                  </strong>
                </div>
              ))}
            </div>

            {selectedParticipant.status === "PENDING" && (
              <div className={styles.panelActions}>
                <button
                  className={styles.declineButton}
                  onClick={() =>
                    updateStatus(selectedParticipant.id, "DECLINED")
                  }
                >
                  Decline
                </button>

                <button
                  className={styles.acceptButton}
                  onClick={() =>
                    updateStatus(selectedParticipant.id, "ACCEPTED")
                  }
                >
                  Accept
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
