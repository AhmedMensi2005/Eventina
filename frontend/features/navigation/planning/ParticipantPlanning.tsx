"use client";

import type { PlanningItem } from "@/features/event_management/planning/Planning";
import { clockOf } from "@/features/navigation/events/eventPresentation";
import { groupByDay } from "./scheduleDays";
import styles from "@/features/navigation/events/EventPage.module.css";

// Read-only schedule of the public event page: time, title and the activity's details.
export default function ParticipantPlanning({ items }: { items: PlanningItem[] }) {
  const days = groupByDay(items);
  const showDays = days.length > 1;

  return (
    <section className={styles.tabCard}>
      <h2 className={styles.tabTitle}>Schedule of the event</h2>
      <div className={styles.schedule}>
        {days.map((day) => (
          <div key={day.day}>
            {showDays && <p className={styles.dayLabel}>{day.label}</p>}
            {day.items.map((item) => (
              <div key={item.id} className={styles.session}>
                <span className={styles.time}>{clockOf(item.startsAt)}</span>
                <div className={styles.sessionText}>
                  <span className={styles.sessionTitle}>{item.title}</span>
                  {item.description?.trim() && <span className={styles.sessionNote}>{item.description}</span>}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
