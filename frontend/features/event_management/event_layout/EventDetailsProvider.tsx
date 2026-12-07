
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useParams } from "next/navigation";

import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";

interface EventDetailsContextValue {
  event: Event | null;
  eventId: number;
  loading: boolean;
  error: string;
}

const EventDetailsContext =
  createContext<EventDetailsContextValue | undefined>(undefined);

export function EventDetailsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const params = useParams<{ id: string }>();
  const eventId = Number(params.id);

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError("");
      setEvent(null);

      if (!Number.isInteger(eventId) || eventId <= 0) {
        if (active) {
          setError("Identifiant d'événement invalide.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await eventService.getEventById(eventId);

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        console.error("EventDetailsProvider error:", err);

        if (active) {
          setError("Impossible de récupérer les informations de l'événement.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [eventId]);

  return (
    <EventDetailsContext.Provider
      value={{ event, eventId, loading, error }}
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
