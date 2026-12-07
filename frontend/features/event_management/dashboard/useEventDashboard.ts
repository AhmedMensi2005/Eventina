"use client";

import { useEffect, useState } from "react";
import { getEventDashboard } from "@/services/dashboard.service";
import { eventService } from "@/services/event.service";
import type { EventStatus } from "@/types/event";
import type { EventDashboardData } from "./dashboard.types";
import { dashboardErrorMessage } from "./dashboardError";

const REFRESH_MS = 15000;

type State = {
  eventId: number;
  data: EventDashboardData | null;
  eventStatus: EventStatus | null;
  error: string;
};

export function useEventDashboard(eventId: number) {
  const [state, setState] = useState<State>({ eventId, data: null, eventStatus: null, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function load() {
      try {
        const [data, event] = await Promise.all([
          getEventDashboard(eventId),
          eventService.getEventById(eventId),
        ]);
        if (active) setState({ eventId, data, eventStatus: event.status, error: "" });
      } catch (error) {
        if (!active) return;
        // Keep the last figures of this event on screen when only a refresh fails.
        setState((previous) => ({
          ...(previous.eventId === eventId ? previous : { eventId, data: null, eventStatus: null }),
          error: dashboardErrorMessage(error),
        }));
      }
      // Schedule the next refresh only after this one has finished.
      if (active) timer = setTimeout(load, REFRESH_MS);
    }

    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [eventId, attempt]);

  // Never show another event's figures while the new ones are loading.
  const current = state.eventId === eventId;

  return {
    data: current ? state.data : null,
    eventStatus: current ? state.eventStatus : null,
    error: current ? state.error : "",
    retry: () => setAttempt((value) => value + 1),
  };
}
