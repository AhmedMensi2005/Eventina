"use client";

import { useEffect, useState } from "react";

import { useEventDetails } from
  "@/features/navigation/events/EventDetailsProvider";

import ParticipantPlanning from
  "@/features/navigation/planning/ParticipantPlanning";

import EmptyState from "@/components/shared/EmptyState/EmptyState";

import type { PlanningItem } from
  "@/features/event_management/planning/Planning";

export default function ParticipantPlanningContent() {
  const { event, eventId } = useEventDetails();

  const [items, setItems] = useState<PlanningItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPlanning() {
      try {
        setLoading(true);
        setError("");

        /*
         * L'appel API sera ajouté après vérification
         * de la route GET exacte dans Swagger.
         */

        if (active) {
          setItems([]);
        }
      } catch (err) {
        console.error("Erreur chargement planning :", err);
        if (active) {
          setError("Impossible de charger le planning.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (eventId > 0) {
      void loadPlanning();
    }

    return () => {
      active = false;
    };
  }, [eventId]);

  if (loading) {
    return <p role="status">Chargement du planning...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!event) return null;

  if (items.length === 0) {
    return (
      <EmptyState
        title="Le planning sera bientôt disponible"
        description="Les activités de cet événement seront affichées ici."
      />
    );
  }

  return (
    <ParticipantPlanning
      items={items}
      eventStartsAt={event.startsAt}
      eventEndsAt={event.endsAt}
    />
  );
}
