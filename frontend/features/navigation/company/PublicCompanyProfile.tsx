"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import EmptyState from "@/components/shared/EmptyState/EmptyState";
import { avatarLetter } from "@/features/admin/company/companyProfileData";
import profile from "@/features/admin/company/CompanyProfile.module.css";
import { getPublicCompany, type PublicCompany } from "@/services/company-directory.service";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";
import ParticipantEventCard from "../events/ParticipantEventCard";
import listing from "../events/ParticipantEventsPage.module.css";
import styles from "./PublicCompany.module.css";

type ProfileState =
  | { status: "loading" | "missing" | "error" }
  | { status: "ready"; company: PublicCompany; events: Event[] };

export default function PublicCompanyProfile({ companyId }: { companyId: number | null }) {
  const [state, setState] = useState<ProfileState>({ status: companyId === null ? "missing" : "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (companyId === null) return;
    let active = true;
    async function load(id: number) {
      try {
        const company = await getPublicCompany(id);
        if (!active) return;
        if (!company) {
          setState({ status: "missing" });
          return;
        }
        const events = await eventService.getAvailableEvents();
        if (active) setState({ status: "ready", company, events: events.filter((event) => event.companyId === company.id) });
      } catch {
        if (active) setState({ status: "error" });
      }
    }
    void load(companyId);
    return () => { active = false; };
  }, [companyId, attempt]);

  return (
    <main className={`${profile.page} ${styles.profile}`}>
      <Link href="/company" className={profile.link}>Toutes les organisations</Link>
      {state.status === "loading" && <p role="status">Chargement de l’organisation…</p>}
      {state.status === "missing" && (
        <EmptyState title="Organisation introuvable" description="Cette organisation n’existe pas ou n’est plus disponible." />
      )}
      {state.status === "error" && (
        <div className={profile.card} role="alert">
          <p>Impossible de charger l’organisation ou ses événements.</p>
          <button type="button" className={profile.button} onClick={() => {
            setState({ status: "loading" });
            setAttempt((previous) => previous + 1);
          }}>Réessayer</button>
        </div>
      )}
      {state.status === "ready" && (
        <>
          <header className={`${profile.card} ${profile.hero}`}>
            <span className={profile.letter} aria-hidden="true">{avatarLetter(state.company.name)}</span>
            <div className={profile.identity}>
              <h1 className={profile.title}>{state.company.name}</h1>
              <div className={profile.pills}>
                <span className={profile.pill}>
                  {state.events.length} événement{state.events.length > 1 ? "s publics" : " public"}
                </span>
              </div>
            </div>
          </header>
          <section className={profile.card} aria-labelledby="company-events">
            <h2 id="company-events">Événements publics</h2>
            {state.events.length === 0
              ? <EmptyState title="Aucun événement public" description="Cette organisation n’a pas d’événement public disponible." />
              : <div className={listing.grid}>
                  {state.events.map((event) => <ParticipantEventCard key={event.id} event={event} />)}
                </div>}
          </section>
        </>
      )}
    </main>
  );
}
