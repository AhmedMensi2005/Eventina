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
  const invalidEventId = !Number.isInteger(eventId) || eventId <= 0;

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvent = useCallback(async () => {
    try {
      const data = await eventService.getAvailableEventById(eventId);
      setEvent(data);
      setError(null);
    } catch (err) {
      console.error("Erreur chargement événement :", err);
      setEvent(null);
      setError("Impossible de charger cet événement.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const reloadEvent = useCallback(async () => {
    if (invalidEventId) return;
    setLoading(true);
    setError(null);
    await fetchEvent();
  }, [fetchEvent, invalidEventId]);

  useEffect(() => {
    if (invalidEventId) return;
    let cancelled = false;
    eventService
      .getAvailableEventById(eventId)
      .then((data) => {
        if (cancelled) return;
        setEvent(data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Erreur chargement événement :", err);
        setEvent(null);
        setError("Impossible de charger cet événement.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId, invalidEventId]);

  return (
    <EventDetailsContext.Provider
      value={{
        event,
        eventId,
        loading: invalidEventId ? false : loading,
        error: invalidEventId ? "Identifiant de l'événement invalide." : error,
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