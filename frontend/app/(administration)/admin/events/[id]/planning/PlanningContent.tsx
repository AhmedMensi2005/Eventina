"use client";

import { useEffect, useState } from "react";
import Planning, { type PlanningInput, type PlanningItem } from "@/features/event_management/planning/Planning";
import { getCurrentUser } from "@/services/auth.service ";
import styles from "@/features/event_management/planning/Planning.module.css";

// Temporary examples for building the interface; these are not database records.
const demoItems: PlanningItem[] = [
  {
    id: 1,
    title: "Welcome",
    description: "Welcome, settling in, and introductions.",
    startsAt: "2026-11-20T18:00:00",
    endsAt: "2026-11-20T18:20:00",
  },
  {
    id: 2,
    title: "Talk",
    description: "An inspiring session to start the discussion.",
    startsAt: "2026-11-20T18:20:00",
    endsAt: "2026-11-20T19:00:00",
  },
  {
    id: 3,
    title: "Roundtable",
    description: "Explore different perspectives and share experiences.",
    startsAt: "2026-11-20T19:00:00",
    endsAt: "2026-11-20T19:45:00",
  },
  {
    id: 4,
    title: "Networking reception",
    description: "Continue conversations in a relaxed setting.",
    startsAt: "2026-11-20T19:45:00",
    endsAt: "2026-11-20T20:30:00",
  },
  {
    id: 5,
    title: "Interactive workshop",
    description: "A second day to exchange ideas and work together.",
    startsAt: "2026-11-21T09:00:00",
    endsAt: "2026-11-21T11:00:00",
  },
  {
    id: 6,
    title: "Late-night meetup",
    description: "An activity that starts on the first day and ends after midnight.",
    startsAt: "2026-11-20T23:00:00",
    endsAt: "2026-11-21T01:00:00",
  },
  {
    id: 7,
    title: "Coffee break",
    description: null,
    startsAt: "2026-11-21T11:00:00",
    endsAt: "2026-11-21T11:15:00",
  },
  {
    id: 8,
    title: "Wrap-up and closing",
    description: "Share ideas from the workshop and plan future meetups.",
    startsAt: "2026-11-21T11:15:00",
    endsAt: "2026-11-21T12:00:00",
  },
];

// The existing event layout supplies the shared header, tabs, and sidebar.
export default function PlanningContent() {
  const [items, setItems] = useState<PlanningItem[]>(demoItems);
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    getCurrentUser()
      .then((user) => setCanEdit(user.role === "ADMIN" || user.role === "MANAGER"))
      .catch(() => setCanEdit(false));
  }, []);

  // Update the preview in memory; database saving will replace this callback later.
  async function saveActivity(input: PlanningInput, itemId: number | null) {
    setItems((current) => {
      if (itemId !== null) {
        return current.map((item) => item.id === itemId ? { ...input, id: itemId } : item);
      }
      const nextId = Math.max(0, ...current.map((item) => item.id)) + 1;
      return [...current, { ...input, id: nextId }];
    });
  }

  return (
    <div>
      <p className={`text-label ${styles.demoNotice}`}>
        Schedule preview · Sample data.{" "}
        {canEdit
          ? "Changes reset when you reload the page."
          : "Read-only view: only admins and the event manager can change the schedule."}
      </p>
      <Planning
        items={items}
        eventStartsAt="2026-11-20T18:00:00"
        eventEndsAt="2026-11-21T12:00:00"
        onSave={canEdit ? saveActivity : undefined}
      />
    </div>
  );
}
