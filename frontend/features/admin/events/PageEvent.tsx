
"use client";

import { useEffect, useMemo, useState } from "react";

import EventCard from "./EventCard";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import EventFilters from "./EventFilters";

import type {
  TabType,
  DateFilterType,
} from "./EventFilters";

import type { Event } from "@/types/event";
import {
  eventService,
  type EventSearchParams,
} from "@/services/event.service";

import styles from "./PageEvent.module.css";

export default function PageEvent() {
  // État des événements
  const [events, setEvents] = useState<Event[]>([]);
  const [allEvents, setAllEvents] = useState<Event[]>([]);

  // État du chargement et des erreurs
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // État des filtres
  const [activeTab, setActiveTab] =
    useState<TabType>("ALL");

  const [search, setSearch] = useState("");

  const [dateFilter, setDateFilter] =
    useState<DateFilterType>("ALL");

  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Date actuelle
  const [today, setToday] = useState<Date | null>(null);
  const [filtersReady, setFiltersReady] = useState(false);

  // Initialiser les filtres depuis l'URL pour conserver l'état au rechargement.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const date = params.get("date");
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    setToday(currentDate);
    setSearch(params.get("search") ?? "");
    setCategoryFilter(params.get("category") ?? "ALL");
    if (tab === "UPCOMING" || tab === "DRAFT" || tab === "PAST") {
      setActiveTab(tab);
    }
    if (date === "THIS_MONTH" || date === "UPCOMING" || date === "PAST") {
      setDateFilter(date);
    }
    setFiltersReady(true);
  }, []);

  // Garder les compteurs globaux indépendants de la recherche active.
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const data = await eventService.getAllEvents();
        setAllEvents(data);
      } catch (err) {
        console.error(
          "Erreur de récupération des événements :",
          err
        );
        setError("Impossible de charger les événements.");
      }
    };

    fetchEvents();
  }, []);

  // Mettre à jour l'URL et charger les résultats filtrés depuis le backend.
  useEffect(() => {
    if (!filtersReady || !today) return;

    const urlParams = new URLSearchParams();
    if (search.trim()) urlParams.set("search", search.trim());
    if (categoryFilter !== "ALL") urlParams.set("category", categoryFilter);
    if (activeTab !== "ALL") urlParams.set("tab", activeTab);
    if (dateFilter !== "ALL") urlParams.set("date", dateFilter);

    const query = urlParams.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);

    const midnight = new Date(today);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    let dateFrom = dateFilter === "THIS_MONTH" ? monthStart : undefined;
    if (dateFilter === "UPCOMING" || activeTab === "UPCOMING") {
      dateFrom = midnight;
    }
    const dateTo = dateFilter === "THIS_MONTH"
      ? new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59)
      : undefined;
    const endsBefore = activeTab === "PAST" || dateFilter === "PAST"
      ? midnight
      : undefined;
    const asLocalDateTime = (value: Date) => {
      const pad = (part: number) => String(part).padStart(2, "0");
      return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
    };

    let isCurrentRequest = true;
    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        setError("");
        const criteria: EventSearchParams = {
          search: search.trim() || undefined,
          category: categoryFilter === "ALL" ? undefined : categoryFilter,
          status: activeTab === "DRAFT"
            ? "DRAFT"
            : activeTab === "UPCOMING"
              ? "PUBLISHED"
              : undefined,
          dateFrom: dateFrom ? asLocalDateTime(dateFrom) : undefined,
          dateTo: dateTo ? asLocalDateTime(dateTo) : undefined,
          endsBefore: endsBefore ? asLocalDateTime(endsBefore) : undefined,
        };
        // L'endpoint accepte des critères optionnels : un objet vide renvoie
        // tous les événements et les critères renseignés viennent des filtres.
        const results = await eventService.searchEvents(criteria);
        if (isCurrentRequest) setEvents(results);
      } catch (err) {
        console.error("Erreur lors de la recherche des événements :", err);
        if (isCurrentRequest) setError("Impossible de rechercher les événements.");
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    }, 250);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timer);
    };
  }, [filtersReady, today, search, categoryFilter, activeTab, dateFilter]);

  // AJOUT D'UN NOUVEL ÉVÉNEMENT
  const handleEventCreated = (newEvent: Event) => {
    setEvents((previousEvents) => [
      newEvent,
      ...previousEvents,
    ]);
    setAllEvents((previousEvents) => [newEvent, ...previousEvents]);

    // Réinitialiser les filtres pour afficher
    // immédiatement le nouvel événement
    setActiveTab("ALL");
    setSearch("");
    setDateFilter("ALL");
    setCategoryFilter("ALL");
  };

  // CALCUL DES COMPTEURS
  const counts = useMemo(() => {
    if (!today) {
      return {
        all: allEvents.length,
        upcoming: 0,
        draft: 0,
        past: 0,
      };
    }

    return {
      all: allEvents.length,

      upcoming: allEvents.filter(
        (event) =>
          new Date(event.startsAt) >= today &&
          event.status === "PUBLISHED"
      ).length,

      draft: allEvents.filter(
        (event) => event.status === "DRAFT"
      ).length,

      past: allEvents.filter(
        (event) =>
          new Date(event.endsAt) < today
      ).length,
    };
  }, [allEvents, today]);

  // FILTRAGE DES ÉVÉNEMENTS
  const filteredEvents = useMemo(() => {
    if (!today) return [];

    return events.filter((event) => {
      const eventStart = new Date(event.startsAt);
      const eventEnd = new Date(event.endsAt);

      const searchValue = search
        .toLowerCase()
        .trim();

      // Recherche par titre, lieu ou catégorie
      const matchesSearch =
        event.title.toLowerCase().includes(searchValue) ||
        event.location.toLowerCase().includes(searchValue) ||
        event.categorie.toLowerCase().includes(searchValue);

      if (!matchesSearch) {
        return false;
      }

      if (categoryFilter !== "ALL" &&
        event.categorie.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }

      // Filtrage par onglet
      let matchesTab = true;

      switch (activeTab) {
        case "UPCOMING":
          matchesTab =
            eventStart >= today &&
            event.status === "PUBLISHED";
          break;

        case "DRAFT":
          matchesTab =
            event.status === "DRAFT";
          break;

        case "PAST":
          matchesTab = eventEnd < today;
          break;

        case "ALL":
        default:
          matchesTab = true;
          break;
      }

      if (!matchesTab) {
        return false;
      }

      // Filtrage par date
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
  }, [
    events,
    activeTab,
    search,
    dateFilter,
    categoryFilter,
    today,
  ]);

  // RÉINITIALISATION DES FILTRES
  const resetFilters = () => {
    setActiveTab("ALL");
    setSearch("");
    setDateFilter("ALL");
    setCategoryFilter("ALL");
  };

  return (
    <div className={styles.eventsPage}>
      {/* EN-TÊTE DE LA PAGE */}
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
      </section>

      {/* BARRE DES FILTRES ET CRÉATION */}
      <div className={styles.eventsToolbar}>
        <EventFilters
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          search={search}
          setSearch={setSearch}
          dateFilter={dateFilter}
          setDateFilter={setDateFilter}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          counts={counts}
          onEventCreated={handleEventCreated}
        />
      </div>

      {/* LISTE DES ÉVÉNEMENTS */}
      <section className={styles.section}>
        <p className={styles.sectionLabel}>
          Vos événements
        </p>

        {loading ? (
          <div className={styles.loading}>
            Chargement des événements...
          </div>
        ) : error ? (
          <div
            className={styles.loading}
            role="alert"
          >
            {error}

            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Réessayer
            </button>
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
          <EmptyState
            onReset={resetFilters}
          />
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
