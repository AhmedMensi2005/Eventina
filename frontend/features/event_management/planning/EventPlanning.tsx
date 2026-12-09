"use client";

import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { planningService, type ScheduleInput, type ScheduleItem } from "@/services/planning.service";
import type { Event } from "@/types/event";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import ParticipantPlanning from "@/features/navigation/planning/ParticipantPlanning";
import Planning from "./Planning";

export default function EventPlanning({ event, editable = false }: { event: Event; editable?: boolean }) {
  const [items, setItems] = useState<ScheduleItem[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    (editable ? planningService.getSchedule : planningService.getPublicSchedule)(event.id, controller.signal).then((schedule) => {
      if (!controller.signal.aborted) setItems(schedule);
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      const status = isAxiosError(cause) ? cause.response?.status : undefined;
      if (status === 401 || (status === 403 && !localStorage.getItem("access_token"))) {
        setError("Sign in to view this schedule.");
      } else if (status === 403) {
        setError("You do not have access to this schedule.");
      } else {
        setError("Could not load the schedule. Please try again.");
      }
    });
    return () => controller.abort();
  }, [event.id, editable]);

  async function saveActivity(input: ScheduleInput, itemId: number | null) {
    try {
      const saved = itemId === null
        ? await planningService.create(event.id, input)
        : await planningService.update(event.id, itemId, input);
      setItems((current) => [...(current ?? []).filter((item) => item.id !== saved.id), saved]);
    } catch (cause) {
      if (isAxiosError<{ message?: string }>(cause)) {
        const response = cause.response;
        if (response?.status === 400 && response.data?.message) {
          throw new Error(response.data.message);
        }
        if (response?.status === 401) throw new Error("Sign in again to save this activity.");
        if (response?.status === 403) throw new Error("You do not have permission to save this activity.");
      }
      throw new Error("Could not save the activity. Please try again.");
    }
  }

  if (error) return <p role="alert">{error}</p>;
  if (!items) return <p role="status">Loading schedule…</p>;
  if (!editable && items.length === 0) {
    return <EmptyState title="The schedule is coming soon"
      description="The activities of this event will appear here." />;
  }

  const schedule = { items, eventStartsAt: event.startsAt, eventEndsAt: event.endsAt };
  return editable
    ? <Planning {...schedule} onSave={saveActivity} />
    : <ParticipantPlanning items={items} />;
}
