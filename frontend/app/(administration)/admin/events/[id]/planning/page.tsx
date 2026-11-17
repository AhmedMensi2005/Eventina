"use client";

import { useState } from "react";
import Planning, { type PlanningInput, type PlanningItem } from "@/features/event_management/planning/Planning";
import styles from "@/features/event_management/planning/Planning.module.css";

// Temporary examples for building the interface; these are not database records.
const demoItems: PlanningItem[] = [
  {
    id: 1,
    title: "Accueil",
    description: "Bienvenue, installation et premiers échanges.",
    startsAt: "2026-11-20T18:00:00",
    endsAt: "2026-11-20T18:20:00",
  },
  {
    id: 2,
    title: "Conférence",
    description: "Un temps d’inspiration pour ouvrir la discussion.",
    startsAt: "2026-11-20T18:20:00",
    endsAt: "2026-11-20T19:00:00",
  },
  {
    id: 3,
    title: "Table ronde",
    description: "Croiser les points de vue et partager ses expériences.",
    startsAt: "2026-11-20T19:00:00",
    endsAt: "2026-11-20T19:45:00",
  },
  {
    id: 4,
    title: "Cocktail",
    description: "Poursuivre les rencontres dans un cadre convivial.",
    startsAt: "2026-11-20T19:45:00",
    endsAt: "2026-11-20T20:30:00",
  },
  {
    id: 5,
    title: "Atelier participatif",
    description: "Une deuxième journée pour échanger et construire ensemble.",
    startsAt: "2026-11-21T09:00:00",
    endsAt: "2026-11-21T11:00:00",
  },
  {
    id: 6,
    title: "Rencontres nocturnes",
    description: "Une activité qui commence le premier jour et se termine après minuit.",
    startsAt: "2026-11-20T23:00:00",
    endsAt: "2026-11-21T01:00:00",
  },
  {
    id: 7,
    title: "Pause café",
    description: null,
    startsAt: "2026-11-21T11:00:00",
    endsAt: "2026-11-21T11:15:00",
  },
  {
    id: 8,
    title: "Bilan et clôture",
    description: "Partager les idées de l’atelier et préparer les prochaines rencontres.",
    startsAt: "2026-11-21T11:15:00",
    endsAt: "2026-11-21T12:00:00",
  },
];

// The existing event layout supplies the shared header, tabs, and sidebar.
export default function PlanningPage() {
  const [items, setItems] = useState<PlanningItem[]>(demoItems);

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
        Aperçu du planning · Données de démonstration. Les modifications sont réinitialisées au rechargement.
      </p>
      <Planning
        items={items}
        eventStartsAt="2026-11-20T18:00:00"
        eventEndsAt="2026-11-21T12:00:00"
        onSave={saveActivity}
      />
    </div>
  );
}
