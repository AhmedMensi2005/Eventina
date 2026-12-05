"use client";

import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import {
  registrationStatusLabels,
  type Participant,
  type ParticipantAnswer,
  type RegistrationStatus,
} from "@/features/event_management/participants/participantsData";
import {
  approveRegistration,
  declineRegistration,
  getParticipantAnswers,
  getParticipants,
} from "@/services/participants.service";

import styles from "./page.module.css";

type StatusFilter = "ALL" | RegistrationStatus;

function requestErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The request timed out. Please try again.";
    }

    const responseData: unknown = error.response?.data;
    const responseBody =
      responseData && typeof responseData === "object"
        ? (responseData as { detail?: unknown; message?: unknown })
        : undefined;
    const responseMessage = responseBody?.detail ?? responseBody?.message;
    if (typeof responseMessage === "string" && responseMessage.trim()) {
      return responseMessage;
    }

    if (!error.response) {
      return "Unable to connect to the server. Please try again.";
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to load participants. Please try again.";
}

function displayAnswer(content: string | string[]): string {
  return Array.isArray(content) ? content.join(", ") : content;
}

export default function ParticipantsPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params.id);

  // A different event starts with its own loading and selection state.
  return <ParticipantsContent key={eventId} eventId={eventId} />;
}

function ParticipantsContent({ eventId }: { eventId: number }) {

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [selectedParticipant, setSelectedParticipant] =
    useState<Participant | null>(null);
  const [answers, setAnswers] = useState<ParticipantAnswer[]>([]);
  const [answersLoading, setAnswersLoading] = useState(false);
  const [answersError, setAnswersError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [processingRegistrationId, setProcessingRegistrationId] =
    useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const selectedRegistrationId = selectedParticipant?.registrationId;

  const selectParticipant = (participant: Participant | null) => {
    setSelectedParticipant(participant);
    setAnswers([]);
    setAnswersError("");
    setAnswersLoading(participant !== null);
    setActionError("");
    setActionSuccess("");
  };

  const refreshParticipants = useCallback(async () => {
    if (!Number.isSafeInteger(eventId) || eventId < 1) {
      setParticipants([]);
      setLoadError("This event URL does not contain a valid event ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const loadedParticipants = await getParticipants(eventId);
      setParticipants(loadedParticipants);
      setSelectedParticipant((current) =>
        current
          ? loadedParticipants.find(
              (participant) =>
                participant.registrationId === current.registrationId
            ) ?? null
          : null
      );
    } catch (error) {
      setLoadError(requestErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const handleRegistrationAction = async (
    action: "approve" | "decline"
  ) => {
    if (!selectedParticipant) return;

    const registrationId = selectedParticipant.registrationId;
    setProcessingRegistrationId(registrationId);
    setActionError("");
    setActionSuccess("");

    try {
      if (action === "approve") {
        await approveRegistration(registrationId);
        setActionSuccess(
          "Registration approved. A ticket was issued and its acceptance email was queued for delivery."
        );
      } else {
        await declineRegistration(registrationId);
        setActionSuccess("Registration declined.");
      }

      await refreshParticipants();
    } catch (error) {
      setActionError(requestErrorMessage(error));
      await refreshParticipants();
    } finally {
      setProcessingRegistrationId(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const request = Number.isSafeInteger(eventId) && eventId > 0
      ? getParticipants(eventId)
      : Promise.reject(new Error("This event URL does not contain a valid event ID."));

    request
      .then((loadedParticipants) => {
        if (!cancelled) setParticipants(loadedParticipants);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(requestErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [eventId]);

  useEffect(() => {
    if (selectedRegistrationId === undefined) {
      return;
    }

    let cancelled = false;
    getParticipantAnswers(selectedRegistrationId)
      .then((loadedAnswers) => {
        if (!cancelled) setAnswers(loadedAnswers);
      })
      .catch((error: unknown) => {
        if (!cancelled) setAnswersError(requestErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setAnswersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedRegistrationId]);

  const filteredParticipants = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return participants.filter((participant) => {
      const fullName = `${participant.firstName} ${participant.lastName}`
        .trim()
        .toLowerCase();
      const matchesSearch =
        fullName.includes(normalizedSearch) ||
        participant.email.toLowerCase().includes(normalizedSearch);
      const matchesFilter = filter === "ALL" || participant.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [participants, search, filter]);

  const countByStatus = (status: RegistrationStatus) =>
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

        <button
          type="button"
          className={styles.viewButton}
          onClick={() => void refreshParticipants()}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {loadError && (
        <div className={styles.error} role="alert">
          <span>{loadError}</span>
          <button
            type="button"
            className={styles.viewButton}
            onClick={() => void refreshParticipants()}
            disabled={loading}
          >
            Try again
          </button>
        </div>
      )}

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
          <strong>{countByStatus("CONFIRMED")}</strong>
        </article>

        <article className={styles.statCard}>
          <span>Cancelled</span>
          <strong>{countByStatus("CANCELLED")}</strong>
        </article>
      </section>

      <section className={styles.content}>
        <div className={styles.toolbar}>
          <input
            className={styles.search}
            type="search"
            placeholder="Search by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            className={styles.filter}
            value={filter}
            onChange={(event) => setFilter(event.target.value as StatusFilter)}
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Accepted</option>
            <option value="CANCELLED">Cancelled</option>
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
              {loading && (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    Loading registrations…
                  </td>
                </tr>
              )}

              {!loading &&
                !loadError &&
                participants.length === 0 && (
                  <tr>
                    <td colSpan={5} className={styles.empty}>
                      No registrations for this event yet.
                    </td>
                  </tr>
                )}

              {!loading &&
                participants.length > 0 &&
                filteredParticipants.map((participant) => (
                  <tr key={participant.registrationId}>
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
                        {registrationStatusLabels[participant.status]}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.viewButton}
                        onClick={() => selectParticipant(participant)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}

              {!loading &&
                participants.length > 0 &&
                filteredParticipants.length === 0 && (
                  <tr>
                    <td colSpan={5} className={styles.empty}>
                      No registrations match your search and status filter.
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
          onClick={() => selectParticipant(null)}
        >
          <aside
            className={styles.panel}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>REGISTRATION DETAILS</p>
                <h2>
                  {selectedParticipant.firstName} {selectedParticipant.lastName}
                </h2>
                <p>{selectedParticipant.email}</p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={() => selectParticipant(null)}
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
                <strong>
                  {registrationStatusLabels[selectedParticipant.status]}
                </strong>
              </div>

              {actionError && (
                <p className={styles.error} role="alert">
                  {actionError}
                </p>
              )}
              {actionSuccess && (
                <p className={styles.success} role="status">
                  {actionSuccess}
                </p>
              )}

              <h3>Submitted answers</h3>

              {answersLoading && <p>Loading answers…</p>}

              {answersError && (
                <div className={styles.error} role="alert">
                  <span>{answersError}</span>
                  <button
                    type="button"
                    className={styles.viewButton}
                    onClick={() => {
                      const registrationId = selectedParticipant.registrationId;
                      setAnswersError("");
                      setAnswersLoading(true);
                      getParticipantAnswers(registrationId)
                        .then(setAnswers)
                        .catch((error: unknown) =>
                          setAnswersError(requestErrorMessage(error))
                        )
                        .finally(() => setAnswersLoading(false));
                    }}
                  >
                    Try again
                  </button>
                </div>
              )}

              {!answersLoading && !answersError && answers.length === 0 && (
                <p className={styles.emptyAnswers}>
                  No answers have been submitted for this registration.
                </p>
              )}

              {!answersLoading &&
                !answersError &&
                answers.map((answer) => (
                  <div className={styles.answer} key={answer.questionId}>
                    <p>{answer.question}</p>
                    <strong>{displayAnswer(answer.content)}</strong>
                  </div>
                ))}
            </div>

            {selectedParticipant.status === "PENDING" && (
              <div
                className={styles.panelActions}
                aria-busy={processingRegistrationId === selectedParticipant.registrationId}
              >
                <button
                  type="button"
                  className={styles.declineButton}
                  onClick={() => void handleRegistrationAction("decline")}
                  disabled={processingRegistrationId !== null}
                >
                  {processingRegistrationId === selectedParticipant.registrationId
                    ? "Processing…"
                    : "Decline"}
                </button>

                <button
                  type="button"
                  className={styles.acceptButton}
                  onClick={() => void handleRegistrationAction("approve")}
                  disabled={processingRegistrationId !== null}
                >
                  {processingRegistrationId === selectedParticipant.registrationId
                    ? "Processing…"
                    : "Accept"}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
