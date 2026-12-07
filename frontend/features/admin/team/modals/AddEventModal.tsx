"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Trash2 } from "lucide-react";

import {
  getAssignableEvents,
  getAssignedEvents,
  type User,
} from "@/services/user.service";
import type { Event } from "@/types/event";

import styles from "./AddEventModal.module.css";

interface AddEventModalProps {
  member: User;
  onClose: () => void;
  onAssign: (eventId: number) => Promise<void>;
  onRemove: (eventId: number) => Promise<void>;
}

function requestErrorMessage(error: unknown): string {
  if (isAxiosError<{ detail?: unknown; message?: unknown }>(error)) {
    const responseMessage =
      error.response?.data?.detail ?? error.response?.data?.message;

    if (typeof responseMessage === "string" && responseMessage.trim()) {
      return responseMessage;
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to load events. Please try again.";
}

function formatEventDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AddEventModal({
  member,
  onClose,
  onAssign,
  onRemove,
}: AddEventModalProps) {
  const [assignedEvents, setAssignedEvents] = useState<Event[]>([]);
  const [availableEvents, setAvailableEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");

  const memberName =
    `${member.firstName} ${member.lastName}`.trim() || member.email;

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getAssignedEvents(member.id),
      getAssignableEvents(member.id),
    ])
      .then(([assigned, assignable]) => {
        if (cancelled) return;

        setAssignedEvents(assigned);
        setAvailableEvents(assignable);
        setSelectedEventId(assignable[0]?.id ?? null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(requestErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [member.id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (selectedEventId === null) {
      setError("Please select an event.");
      return;
    }

    const eventToAssign = availableEvents.find(
      (available) => available.id === selectedEventId
    );

    try {
      setSaving(true);
      await onAssign(selectedEventId);

      if (eventToAssign) {
        const nextAvailable = availableEvents.filter(
          (available) => available.id !== selectedEventId
        );

        setAssignedEvents((current) => [...current, eventToAssign]);
        setAvailableEvents(nextAvailable);
        setSelectedEventId(nextAvailable[0]?.id ?? null);
      }
    } catch (err) {
      setError(requestErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (eventToRemove: Event) => {
    setError("");

    try {
      setRemovingId(eventToRemove.id);
      await onRemove(eventToRemove.id);

      setAssignedEvents((current) =>
        current.filter((assigned) => assigned.id !== eventToRemove.id)
      );
      setAvailableEvents((current) => [...current, eventToRemove]);
      setSelectedEventId((current) => current ?? eventToRemove.id);
    } catch (err) {
      setError(requestErrorMessage(err));
    } finally {
      setRemovingId(null);
    }
  };

  const busy = saving || removingId !== null;

  return (
    <div className={styles.overlay} onMouseDown={onClose}>
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-event-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id="add-event-title">Manage events</h2>
            <p>Add or remove events for {memberName}.</p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className={styles.body}>
          {loading ? (
            <p className={styles.message}>Loading events…</p>
          ) : loadError ? (
            <p className={styles.error} role="alert">
              {loadError}
            </p>
          ) : (
            <>
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Assigned events</h3>

                {assignedEvents.length === 0 ? (
                  <p className={styles.message}>
                    No events are currently assigned to this member.
                  </p>
                ) : (
                  <div className={styles.assignedList}>
                    {assignedEvents.map((event) => (
                      <div key={event.id} className={styles.assignedItem}>
                        <div className={styles.assignedInfo}>
                          <strong>{event.title}</strong>
                          <span>{formatEventDate(event.startsAt)}</span>
                        </div>

                        <button
                          type="button"
                          className={styles.removeButton}
                          onClick={() => handleRemove(event)}
                          disabled={busy}
                          aria-label={`Remove ${event.title}`}
                          title="Remove event"
                        >
                          {removingId === event.id ? (
                            "Removing…"
                          ) : (
                            <Trash2 size={16} strokeWidth={1.7} />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Add an event</h3>

                <p className={styles.hint}>
                  {member.role === "MANAGER"
                    ? "This member will become the manager of the selected event. A different current manager will be replaced."
                    : "The selected event will be added to this organizer's events."}
                </p>

                {availableEvents.length === 0 ? (
                  <p className={styles.message}>
                    No more events are available to add to this member.
                  </p>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className={styles.field}>
                      <label htmlFor="event-select">Event</label>

                      <select
                        id="event-select"
                        value={selectedEventId ?? ""}
                        onChange={(event) =>
                          setSelectedEventId(Number(event.target.value))
                        }
                        disabled={busy}
                        required
                      >
                        {availableEvents.map((event) => (
                          <option key={event.id} value={event.id}>
                            {event.title} · {formatEventDate(event.startsAt)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.addRow}>
                      <button
                        type="submit"
                        className={styles.saveButton}
                        disabled={busy}
                      >
                        {saving ? "Adding…" : "Add event"}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onClose}
            disabled={busy}
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
