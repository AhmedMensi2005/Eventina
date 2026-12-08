
"use client";

import CreateEvent from "./CreateEvent";
import type { Event } from "@/types/event";

import styles from "./EventFilters.module.css";

export type TabType =
  | "ALL"
  | "UPCOMING"
  | "DRAFT"
  | "PAST";

export type DateFilterType =
  | "ALL"
  | "THIS_MONTH"
  | "UPCOMING"
  | "PAST";

type EventCounts = {
  all: number;
  upcoming: number;
  draft: number;
  past: number;
};

type EventFiltersProps = {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;

  search: string;
  setSearch: (value: string) => void;

  dateFilter: DateFilterType;
  setDateFilter: (value: DateFilterType) => void;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;

  counts: EventCounts;

  onEventCreated: (event: Event) => void;

  /** Only admins and managers may create events. */
  canCreate: boolean;
};

export default function EventFilters({
  activeTab,
  setActiveTab,
  search,
  setSearch,
  dateFilter,
  setDateFilter,
  categoryFilter,
  setCategoryFilter,
  counts,
  onEventCreated,
  canCreate,
}: EventFiltersProps) {
  return (
    <section className={styles.toolbar}>
      {/* ONGlets DE FILTRAGE */}
      <div className={styles.tabs}>
        <button
          type="button"
          onClick={() => setActiveTab("ALL")}
          className={`${styles.tab} ${
            activeTab === "ALL" ? styles.activeTab : ""
          }`}
        >
          Tous · {counts.all}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("UPCOMING")}
          className={`${styles.tab} ${
            activeTab === "UPCOMING" ? styles.activeTab : ""
          }`}
        >
          À venir · {counts.upcoming}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("DRAFT")}
          className={`${styles.tab} ${
            activeTab === "DRAFT" ? styles.activeTab : ""
          }`}
        >
          Brouillons · {counts.draft}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("PAST")}
          className={`${styles.tab} ${
            activeTab === "PAST" ? styles.activeTab : ""
          }`}
        >
          Passés · {counts.past}
        </button>
      </div>

      {/* RECHERCHE, FILTRE PAR DATE ET CRÉATION */}
      <div className={styles.filters}>
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Rechercher un événement..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Rechercher un événement"
        />

        <select
          className={styles.dateSelect}
          value={dateFilter}
          onChange={(event) =>
            setDateFilter(
              event.target.value as DateFilterType
            )
          }
          aria-label="Filtrer par date"
        >
          <option value="ALL">Toutes les dates</option>
          <option value="THIS_MONTH">Ce mois-ci</option>
          <option value="UPCOMING">À venir</option>
          <option value="PAST">Passés</option>
        </select>

        <select
          className={styles.categorySelect}
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Filtrer par catégorie"
        >
          <option value="ALL">Toutes les catégories</option>
          <option value="Technologie">Technologie</option>
          <option value="Formation">Formation</option>
          <option value="Business">Business</option>
          <option value="Culture">Culture</option>
          <option value="Sport">Sport</option>
          <option value="Autre">Autre</option>
        </select>

        {canCreate && (
          <CreateEvent
            onEventCreated={onEventCreated}
          />
        )}
      </div>
    </section>
  );
}
