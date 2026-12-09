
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
          All · {counts.all}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("UPCOMING")}
          className={`${styles.tab} ${
            activeTab === "UPCOMING" ? styles.activeTab : ""
          }`}
        >
          Upcoming · {counts.upcoming}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("DRAFT")}
          className={`${styles.tab} ${
            activeTab === "DRAFT" ? styles.activeTab : ""
          }`}
        >
          Drafts · {counts.draft}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("PAST")}
          className={`${styles.tab} ${
            activeTab === "PAST" ? styles.activeTab : ""
          }`}
        >
          Past · {counts.past}
        </button>
      </div>

      {/* RECHERCHE, FILTRE PAR DATE ET CRÉATION */}
      <div className={styles.filters}>
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Search for an event..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search for an event"
        />

        <select
          className={styles.dateSelect}
          value={dateFilter}
          onChange={(event) =>
            setDateFilter(
              event.target.value as DateFilterType
            )
          }
          aria-label="Filter by date"
        >
          <option value="ALL">All dates</option>
          <option value="THIS_MONTH">This month</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="PAST">Past</option>
        </select>

        <select
          className={styles.categorySelect}
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="ALL">All categories</option>
          <option value="Technologie">Technology</option>
          <option value="Formation">Training</option>
          <option value="Business">Business</option>
          <option value="Culture">Culture</option>
          <option value="Sport">Sport</option>
          <option value="Bien-être">Wellness</option>
          <option value="Entrepreneuriat">Entrepreneurship</option>
          <option value="Arts">Arts</option>
          <option value="Design">Design</option>
          <option value="Autre">Other</option>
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
