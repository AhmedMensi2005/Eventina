"use client";

import { useEffect, useState } from "react";
import Planning, { type PlanningInput, type PlanningItem } from "@/features/event_management/planning/Planning";
import { getCurrentUser } from "@/services/auth.service ";
import styles from "@/features/event_management/planning/Planning.module.css";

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
