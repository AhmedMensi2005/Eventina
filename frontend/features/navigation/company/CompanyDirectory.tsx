"use client";

import { useEffect, useState } from "react";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import { getPublicCompanies, type PublicCompany } from "@/services/company-directory.service";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";
import { getPublicEventCategories, PublicEventCategoryFilter } from "../events/PublicEventFilters";
import listing from "../events/ParticipantEventsPage.module.css";
import CompanyCard from "./CompanyCard";
import { getCompanyEventStats } from "./companyCardData";
import styles from "./PublicCompany.module.css";

type DirectoryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; companies: PublicCompany[]; events: Event[] };

export default function CompanyDirectory() {
  const [state, setState] = useState<DirectoryState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getPublicCompanies(), eventService.getAvailableEvents()])
      .then(([companies, events]) => {
        if (active) setState({ status: "ready", companies, events });
      })
      .catch(() => { if (active) setState({ status: "error" }); });
    return () => { active = false; };
  }, [attempt]);

  const categories = state.status === "ready" ? getPublicEventCategories(state.events) : [];
  const matchingCompanyIds = state.status === "ready" && category
    ? new Set(state.events
        .filter((event) => event.categorie === category)
        .map((event) => event.companyId))
    : null;
  const companies = state.status === "ready"
    ? state.companies.filter((company) =>
        company.name.toLowerCase().includes(query)
        && (!matchingCompanyIds || matchingCompanyIds.has(company.id)))
    : [];

  const stats = state.status === "ready" ? getCompanyEventStats(state.events) : null;

  function resetFilters() {
    setSearch("");
    setQuery("");
    setCategory("");
  }

  return (
    <main className={listing.page}>
      <header className={listing.hero}>
        <h1>Découvrez les organisations</h1>
        <form className={listing.search} onSubmit={(event) => {
          event.preventDefault();
          setQuery(search.trim().toLowerCase());
        }}>
          <label htmlFor="company-search">Nom de l’organisation</label>
          <input id="company-search" type="search" placeholder="Rechercher par nom…"
            value={search} onChange={(event) => {
              setSearch(event.target.value);
              if (!event.target.value) setQuery("");
            }} />
          <button type="submit">Rechercher</button>
        </form>
      </header>
      <section className={listing.filterBar} aria-label="Filtres des organisations">
        <div className={`${listing.filters} ${styles.filters}`}>
          <button type="button" className={listing.all} onClick={resetFilters}>Toutes les organisations</button>
          <PublicEventCategoryFilter {...{ categories, category, setCategory }} />
        </div>
      </section>
      <section className={listing.results} aria-labelledby="company-results">
        <div className={listing.resultsHeader}>
          <div>
            <h2 id="company-results">Organisations inscrites</h2>
            {state.status === "ready" && <p role="status">{companies.length} organisation{companies.length === 1 ? "" : "s"}</p>}
          </div>
        </div>
        {state.status === "loading" ? (
          <p className={listing.state} role="status">Chargement des organisations…</p>
        ) : state.status === "error" ? (
          <div className={listing.state} role="alert">
            <p>Impossible de charger les organisations ou leurs événements.</p>
            <button type="button" onClick={() => {
              setState({ status: "loading" });
              setAttempt((previous) => previous + 1);
            }}>Réessayer</button>
          </div>
        ) : companies.length === 0 ? (
          state.companies.length === 0
            ? <EmptyState title="Aucune organisation inscrite" description="Les organisations apparaîtront ici après leur inscription." />
            : <EmptyState title="Aucune organisation trouvée" description="Essayez un autre nom ou réinitialisez les filtres." onReset={resetFilters} />
        ) : (
          <div className={styles.cards}>
            {companies.map((company) => (
              <CompanyCard key={company.id} company={company} stats={stats?.get(company.id)} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
