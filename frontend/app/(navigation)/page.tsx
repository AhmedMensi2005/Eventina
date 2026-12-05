"use client";

import { useEffect, useMemo, useState } from "react";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";
import ParticipantEventCard from "@/features/navigation/events/ParticipantEventCard";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import styles from "./page.module.css";

type EventFilter = "ALL" | "UPCOMING" | "THIS_MONTH";

export default function ParticipantEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [filter, setFilter] = useState<EventFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;
    const currentDate = new Date();
    eventService.getAvailableEvents()
      .then((data) => {
        if (active) setEvents(data);
      })
      .catch(() => {
        if (active) setError("Impossible de charger les événements pour le moment.");
      })
      .finally(() => {
        if (active) {
          setNow(currentDate);
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(events.map((event) => event.categorie))).sort(),
    [events]
  );

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return events.filter((event) => {
      const startsAt = new Date(event.startsAt);
      const matchesSearch = [event.title, event.description, event.location, event.categorie]
        .some((value) => value.toLowerCase().includes(query));
      const matchesCategory = category === "ALL" || event.categorie === category;
      const matchesDate = filter === "ALL"
        || (now !== null && filter === "UPCOMING" && startsAt >= now)
        || (now !== null && filter === "THIS_MONTH" && startsAt.getMonth() === now.getMonth() && startsAt.getFullYear() === now.getFullYear());
      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [category, events, filter, now, search]);

  const resetFilters = () => {
    setSearch("");
    setCategory("ALL");
    setFilter("ALL");
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Eventina · Espace participant</p>
          <h1>Découvrez les événements</h1>
          <p className={styles.intro}>Trouvez une expérience qui vous ressemble et rejoignez la communauté Eventina.</p>
        </div>
        <span className={styles.eventCount}>{filteredEvents.length} événement(s)</span>
      </header>

      <section className={styles.toolbar} aria-label="Filtres des événements">
        <label className={styles.search}>
          <span className={styles.srOnly}>Rechercher un événement</span>
          <input type="search" placeholder="Rechercher par titre, lieu..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filtrer par catégorie">
          <option value="ALL">Toutes les catégories</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={filter} onChange={(event) => setFilter(event.target.value as EventFilter)} aria-label="Filtrer par date">
          <option value="ALL">Toutes les dates</option>
          <option value="UPCOMING">À venir</option>
          <option value="THIS_MONTH">Ce mois-ci</option>
        </select>
      </section>

      <section aria-live="polite">
        {loading && <p className={styles.state}>Chargement des événements...</p>}
        {error && <p className={`${styles.state} ${styles.error}`} role="alert">{error}</p>}
        {!loading && !error && filteredEvents.length === 0 && <EmptyState onReset={resetFilters} />}
        {!loading && !error && filteredEvents.length > 0 && (
          <div className={styles.grid}>
            {filteredEvents.map((event) => <ParticipantEventCard key={event.id} event={event} />)}
          </div>
        )}
      </section>
    </main>
  );
}
