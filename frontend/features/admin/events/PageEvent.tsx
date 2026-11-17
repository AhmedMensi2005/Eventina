
"use client";

import { useEffect, useMemo, useState } from "react";

import EventCard from "@/features/admin/events/EventCard";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import CreateEvent from "@/features/admin/events/CreateEvent";
import EventFilters from "@/features/admin/events/EventFilters";


import type {
  TabType,
  DateFilterType,
} from "@/features/admin/events/EventFilters";

import type { Event } from "@/types/event";

import styles from "./PageEvent.module.css";

// ============================================
// DONNÉES TEMPORAIRES
// ============================================

const mockEvents: Event[] = [
  {
    id: 1,
    title: "Conférence Tech 2026",
    description: "Une conférence dédiée aux nouvelles technologies.",
    objectives: "Découvrir les dernières innovations.",
    categorie: "Technologie",
    location: "Tunis",
    startsAt: "2026-11-20T14:30:00",
    endsAt: "2026-11-20T18:00:00",
    capacity: 100,
    status: "PUBLISHED",
    privacy: "PUBLIC",
  },
  {
    id: 2,
    title: "Workshop React & Next.js",
    description: "Un atelier pratique de développement web.",
    objectives: "Apprendre à créer une application moderne.",
    categorie: "Formation",
    location: "Sousse",
    startsAt: "2026-11-25T09:00:00",
    endsAt: "2026-11-25T12:00:00",
    capacity: 30,
    status: "DRAFT",
    privacy: "PRIVATE",
  },
  {
    id: 3,
    title: "Innovation & Entrepreneuriat",
    description: "Une rencontre autour des projets innovants.",
    objectives: "Encourager les échanges et les collaborations.",
    categorie: "Business",
    location: "Sfax",
    startsAt: "2026-12-02T10:00:00",
    endsAt: "2026-12-02T16:00:00",
    capacity: 80,
    status: "CANCELLED",
    privacy: "PUBLIC",
  },
];

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

export default function PageEvent() {
  const [activeTab, setActiveTab] = useState<TabType>("ALL");

  const [search, setSearch] = useState("");

  const [dateFilter, setDateFilter] =
    useState<DateFilterType>("ALL");

  const [today, setToday] = useState<Date | null>(null);

  // ============================================
  // DATE ACTUELLE
  // ============================================

  useEffect(() => {
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    setToday(currentDate);
  }, []);

  // ============================================
  // COMPTEURS
  // ============================================

  const counts = useMemo(() => {
    if (!today) {
      return {
        all: mockEvents.length,
        upcoming: 0,
        draft: 0,
        past: 0,
      };
    }

    return {
      all: mockEvents.length,

      upcoming: mockEvents.filter((event) => {
        return (
          new Date(event.startsAt) >= today &&
          event.status !== "CANCELLED"
        );
      }).length,

      draft: mockEvents.filter(
        (event) => event.status === "DRAFT"
      ).length,

      past: mockEvents.filter(
        (event) => new Date(event.endsAt) < today
      ).length,
    };
  }, [today]);

  // ============================================
  // FILTRAGE DES ÉVÉNEMENTS
  // ============================================

  const filteredEvents = useMemo(() => {
    if (!today) return [];

    return mockEvents.filter((event) => {
      const eventStart = new Date(event.startsAt);
      const eventEnd = new Date(event.endsAt);

      // Recherche
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        event.title.toLowerCase().includes(searchValue) ||
        event.location.toLowerCase().includes(searchValue) ||
        event.categorie.toLowerCase().includes(searchValue);

      if (!matchesSearch) return false;

      // Filtre par onglet
      let matchesTab = true;

      switch (activeTab) {
        case "UPCOMING":
          matchesTab =
            eventStart >= today &&
            event.status !== "CANCELLED";
          break;

        case "DRAFT":
          matchesTab = event.status === "DRAFT";
          break;

        case "PAST":
          matchesTab = eventEnd < today;
          break;

        case "ALL":
        default:
          matchesTab = true;
          break;
      }

      if (!matchesTab) return false;

      // Filtre par date
      let matchesDate = true;

      switch (dateFilter) {
        case "THIS_MONTH":
          matchesDate =
            eventStart.getMonth() === today.getMonth() &&
            eventStart.getFullYear() === today.getFullYear();
          break;

        case "UPCOMING":
          matchesDate = eventStart >= today;
          break;

        case "PAST":
          matchesDate = eventEnd < today;
          break;

        case "ALL":
        default:
          matchesDate = true;
          break;
      }

      return matchesDate;
    });
  }, [activeTab, search, dateFilter, today]);

  // ============================================
  // RÉINITIALISATION DES FILTRES
  // ============================================

  const resetFilters = () => {
    setActiveTab("ALL");
    setSearch("");
    setDateFilter("ALL");
  };

  // ============================================
  // AFFICHAGE
  // ============================================

  return (
    <div className={styles.eventsPage}>

      {/* EN-TÊTE */}

      <section className={styles.pageHeader}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>
            Espace événementiel
          </p>

          <h1 className={styles.pageTitle}>
            Événements
          </h1>

          <p className={styles.pageDescription}>
            Créez, coordonnez et suivez tous vos événements.
          </p>
        </div>

        <div className={styles.headerActions}>
          <CreateEvent />
        </div>
      </section>

      {/* BARRE DE FILTRATION */}

      <EventFilters
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        search={search}
        setSearch={setSearch}
        dateFilter={dateFilter}
        setDateFilter={setDateFilter}
        counts={counts}
      />

      {/* LISTE DES ÉVÉNEMENTS */}

      <section className={styles.section}>
        <p className={styles.sectionLabel}>
          Vos événements
        </p>

        {!today ? (
          <div className={styles.loading}>
            Chargement des événements...
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className={styles.eventsGrid}>
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
              />
            ))}
          </div>
        ) : (
          <EmptyState onReset={resetFilters} />
        )}
      </section>

      {/* PIED DE PAGE */}

      <footer className={styles.footer}>
        <span>
          {filteredEvents.length} événement(s) affiché(s)
        </span>

        <span>
          Eventina · Gestion des événements
        </span>
      </footer>

    </div>
  );
}
