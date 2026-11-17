"use client";

import { useRef, useState, type FormEvent } from "react";
import styles from "./Planning.module.css";

export type PlanningItem = {
  id: number;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
};

export type PlanningInput = Omit<PlanningItem, "id">;

type PlanningProps = {
  items: PlanningItem[];
  eventStartsAt?: string;
  eventEndsAt?: string;
  onSave?: (input: PlanningInput, itemId: number | null) => Promise<void>;
};

// Format a calendar day without converting the backend's local dates to UTC.
function formatDay(day: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00`));
}

// Extract the local time from an ISO date such as 2026-11-20T09:30:00.
function formatTime(dateTime: string) {
  return dateTime.slice(11, 16);
}

// Show activities in chronological order, grouped under their starting day.
export default function Planning({ items, eventStartsAt, eventEndsAt, onSave }: PlanningProps) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [form, setForm] = useState<PlanningInput | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const titleInput = useRef<HTMLInputElement>(null);

  // Open a blank form for a new activity, or prefill it for an existing one.
  function openForm(item?: PlanningItem) {
    setEditingId(item?.id ?? null);
    setForm({
      title: item?.title ?? "",
      description: item?.description ?? "",
      startsAt: (item?.startsAt ?? eventStartsAt ?? "").slice(0, 16),
      endsAt: (item?.endsAt ?? "").slice(0, 16),
    });
    setError("");
    setMessage("");
    // Wait for React to display the form before focusing its first field.
    requestAnimationFrame(() => titleInput.current?.focus());
  }

  // Validate the form, then delegate saving to the parent page.
  async function saveActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !onSave || saving) return;
    setError("");

    const input: PlanningInput = {
      title: form.title.trim(),
      description: form.description?.trim() || null,
      startsAt: form.startsAt.length === 16 ? `${form.startsAt}:00` : form.startsAt,
      endsAt: form.endsAt.length === 16 ? `${form.endsAt}:00` : form.endsAt,
    };

    if (!input.title) {
      setError("A title is required.");
      return;
    }
    if (!input.startsAt || !input.endsAt || input.endsAt <= input.startsAt) {
      setError("The activity must end after it starts.");
      return;
    }
    if ((eventStartsAt && input.startsAt < eventStartsAt)
      || (eventEndsAt && input.endsAt > eventEndsAt)) {
      setError("The activity must be within the event's dates and times.");
      return;
    }
    if (items.some((item) => item.id !== editingId
      && input.startsAt < item.endsAt && input.endsAt > item.startsAt)) {
      setError("These times overlap another activity.");
      return;
    }

    setSaving(true);
    try {
      await onSave(input, editingId);
      setSelectedDay(input.startsAt.slice(0, 10));
      setForm(null);
      setMessage(editingId === null ? "Activity added." : "Activity updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Saving failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Copy before sorting so the component does not modify its parent's data.
  const sortedItems = [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const itemsByDay: Record<string, PlanningItem[]> = {};

  for (const item of sortedItems) {
    const day = item.startsAt.slice(0, 10);
    if (!itemsByDay[day]) {
      itemsByDay[day] = [];
    }
    itemsByDay[day].push(item);
  }

  const days = Object.keys(itemsByDay);
  const activeDay = selectedDay && itemsByDay[selectedDay] ? selectedDay : days[0];
  const visibleItems = activeDay ? itemsByDay[activeDay] : [];

  return (
    <section
      aria-labelledby="planning-title"
      className={styles.card}
    >
      <div className={styles.headingRow}>
        <h2 id="planning-title">Your event schedule</h2>
        {onSave && !form && (
          <button type="button" className={styles.primaryButton} onClick={() => openForm()}>
            Add activity
          </button>
        )}
      </div>
      <p className={styles.introduction}>
        Explore the activities and times for each day.
      </p>

      <p role="status" className={styles.feedback}>{message}</p>

      {form && (
        <form className={styles.editor} onSubmit={saveActivity} aria-labelledby="activity-editor-title">
          <h3 id="activity-editor-title">
            {editingId === null ? "Add activity" : "Edit activity"}
          </h3>
          <fieldset className={styles.formFields} disabled={saving}>
            <div className={styles.field}>
              <label htmlFor="activity-title">Title *</label>
              <input ref={titleInput} id="activity-title" required maxLength={150}
                value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </div>
            <div className={styles.field}>
              <label htmlFor="activity-description">Description</label>
              <textarea id="activity-description" rows={3} value={form.description ?? ""}
                onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <div className={styles.dateFields}>
              <div className={styles.field}>
                <label htmlFor="activity-start">Start date and time *</label>
                <input id="activity-start" type="datetime-local" required
                  min={eventStartsAt?.slice(0, 16)} max={eventEndsAt?.slice(0, 16)}
                  value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} />
              </div>
              <div className={styles.field}>
                <label htmlFor="activity-end">End date and time *</label>
                <input id="activity-end" type="datetime-local" required
                  min={eventStartsAt?.slice(0, 16)} max={eventEndsAt?.slice(0, 16)}
                  value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} />
              </div>
            </div>
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <div className={styles.formActions}>
              <button type="submit" className={styles.primaryButton}>
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" className={styles.secondaryButton}
                onClick={() => { setForm(null); setError(""); }}>
                Cancel
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {days.length > 1 && (
        <div
          aria-label="Choose a day"
          className={styles.daySelector}
        >
          {days.map((day, index) => (
            <button
              key={day}
              type="button"
              aria-pressed={activeDay === day}
              aria-label={`Day ${index + 1}: ${formatDay(day)}`}
              onClick={() => setSelectedDay(day)}
              className={styles.dayButton}
            >
              Day {index + 1}
            </button>
          ))}
        </div>
      )}

      {activeDay && (
        <h3 className={styles.dayHeading}>
          {formatDay(activeDay)}
        </h3>
      )}

      {visibleItems.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>The schedule will be available soon</h3>
          <p className={styles.emptyDescription}>
            No activities have been added to this event yet.
          </p>
          {eventStartsAt && eventEndsAt && (
            <dl className={styles.eventDates}>
              <div>
                <dt className="text-label">Event starts</dt>
                <dd className={styles.eventDateValue}>
                  {formatDay(eventStartsAt.slice(0, 10))} · {formatTime(eventStartsAt)}
                </dd>
              </div>
              <div>
                <dt className="text-label">Event ends</dt>
                <dd className={styles.eventDateValue}>
                  {formatDay(eventEndsAt.slice(0, 10))} · {formatTime(eventEndsAt)}
                </dd>
              </div>
            </dl>
          )}
        </div>
      ) : (
        <ol className={styles.timeline}>
          {visibleItems.map((item) => (
            <li key={item.id} className={styles.activity}>
              <time
                dateTime={item.startsAt}
                className={`text-label ${styles.startTime}`}
              >
                {formatTime(item.startsAt)}
              </time>

              <div className={styles.activityContent}>
                <span
                  aria-hidden="true"
                  className={styles.timelineDot}
                />
                <div className={styles.headingRow}>
                  <h3>{item.title}</h3>
                  {onSave && !form && (
                    <button type="button" className={styles.editButton}
                      aria-label={`Edit ${item.title}`} onClick={() => openForm(item)}>
                      Edit
                    </button>
                  )}
                </div>
                {item.description && (
                  <p className={styles.activityDescription}>
                    {item.description}
                  </p>
                )}
                <p className={`text-label ${styles.endTime}`}>
                  Until <time dateTime={item.endsAt}>{formatTime(item.endsAt)}</time>
                  {item.endsAt.slice(0, 10) !== item.startsAt.slice(0, 10)
                    && ` · ${formatDay(item.endsAt.slice(0, 10))}`}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
