"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useParams } from "next/navigation";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";

type EventDetailsContextType = {
  event: Event | null;
  eventId: number;
  loading: boolean;
  error: string | null;
  reloadEvent: () => Promise<void>;
};

const EventDetailsContext =
  createContext<EventDetailsContextType | undefined>(undefined);

export function EventDetailsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const params = useParams<{ id: string }>();
  const eventId = Number(params.id);

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadEvent = useCallback(async () => {
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setEvent(null);
      setError("Identifiant de l'événement invalide.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await eventService.getAvailableEventById(eventId);
      setEvent(data);
    } catch (err) {
      console.error("Erreur chargement événement :", err);
      setEvent(null);
      setError("Impossible de charger cet événement.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void reloadEvent();
  }, [reloadEvent]);

  return (
    <EventDetailsContext.Provider
      value={{
        event,
        eventId,
        loading,
        error,
        reloadEvent,
      }}
    >
      {children}
    </EventDetailsContext.Provider>
  );
}

export function useEventDetails() {
  const context = useContext(EventDetailsContext);

  if (!context) {
    throw new Error(
      "useEventDetails doit être utilisé dans EventDetailsProvider."
    );
  }

  return context;
}