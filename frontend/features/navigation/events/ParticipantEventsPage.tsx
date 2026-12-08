"use client";

import { useEffect, useState } from "react";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import ParticipantEventCard from "./ParticipantEventCard";
import styles from "./ParticipantEventsPage.module.css";

export default function ParticipantEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [sort, setSort] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const currentDate = new Date();
    eventService.getAvailableEvents()
      .then((data) => { if (active) {
        setNow(currentDate);
        setEvents(data);
      } })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  const categories = Array.from(new Set(events.map((event) => event.categorie).filter(Boolean))).sort();
  const locations = Array.from(new Set(events.map((event) => event.location).filter(Boolean))).sort();
  const filtered = events.filter((event) => {
    const start = new Date(event.startsAt);
    const matchesDate = !date
      || (now !== null && date === "upcoming" && start >= now)
      || (now !== null && date === "month" && start.getMonth() === now.getMonth() && start.getFullYear() === now.getFullYear());

    return matchesDate
      && (!category || category === event.categorie)
      && (!location || location === event.location)
      && [event.title, event.description, event.location, event.categorie]
        .some((value) => value?.toLowerCase().includes(query));
  });
  if (sort === "start") {
    filtered.sort((first, second) => first.startsAt.localeCompare(second.startsAt));
  }

  function resetFilters() {
    setSearch("");
    setQuery("");
    setCategory("");
    setLocation("");
    setDate("");
  }

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <h1>Découvrez les événements<br />qui vous rassemblent.</h1>
        <p>Apprenez, échangez et partagez des moments qui comptent, près de vous.</p>
        <form className={styles.search} onSubmit={(event) => {
          event.preventDefault();
          setQuery(search.trim().toLowerCase());
        }}>
          <label htmlFor="event-search">Votre prochaine rencontre</label>
          <input id="event-search" type="search" placeholder="Rechercher par titre, thème ou lieu…"
            value={search} onChange={(event) => {
              setSearch(event.target.value);
              if (!event.target.value) setQuery("");
            }} />
          <button type="submit">Rechercher</button>
        </form>
      </header>

      <section className={styles.filterBar} aria-label="Filtres des événements">
        <div className={styles.filters}>
          <button type="button" className={styles.all} onClick={resetFilters}>Tous les événements</button>
          <label>Lieu
            <select value={location} onChange={(event) => setLocation(event.target.value)}>
              <option value="">Tous les lieux</option>
              {locations.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Catégorie
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Date
            <select value={date} onChange={(event) => setDate(event.target.value)}>
              <option value="">Toutes les dates</option>
              <option value="upcoming">À venir</option>
              <option value="month">Ce mois-ci</option>
            </select>
          </label>
        </div>
      </section>

      <section className={styles.results} aria-labelledby="event-results">
        <div className={styles.resultsHeader}>
          <div>
            <h2 id="event-results">Événements à découvrir</h2>
            {!loading && !error && <p role="status">{filtered.length} événement{filtered.length === 1 ? "" : "s"}</p>}
          </div>
          <label>Trier par
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="">Ordre par défaut</option>
              <option value="start">Date de début</option>
            </select>
          </label>
        </div>

        {loading ? <p className={styles.state} role="status">Chargement des événements…</p>
          : error ? (
            <div className={styles.state} role="alert">
              <p>Impossible de charger les événements pour le moment.</p>
              <button type="button" onClick={() => {
                setError(false);
                setLoading(true);
                setAttempt((previous) => previous + 1);
              }}>Réessayer</button>
            </div>
          ) : events.length === 0 ? (
            <EmptyState title="Aucun événement disponible"
              description="Les événements seront affichés ici dès leur publication." />
          ) : filtered.length === 0 ? <EmptyState onReset={resetFilters} />
          : <div className={styles.grid}>
              {filtered.map((event) => <ParticipantEventCard key={event.id} event={event} />)}
            </div>}
      </section>
    </main>
  );
}
