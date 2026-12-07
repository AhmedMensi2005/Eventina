<<<<<<< HEAD

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useEventDetails } from "./EventDetailsProvider";
import styles from "./EventNavBar.module.css";

const tabs = [
  { label: "Contexte", slug: "contexte" },
  { label: "Join", slug: "join-form" },
  { label: "Planning", slug: "planning" },
=======
"use client"; 

import Link from "next/link"; 
import { useEffect, useState } from "react";
import { eventService } from "@/services/event.service";
import type { Event } from "@/types/event";
import { useParams, usePathname } from "next/navigation";
import styles from "./EventNavBar.module.css"; 

const tabs = [
  { label: "Dashboard", slug: "dashboard" },
  { label: "Description", slug: "description" },
  { label: "Context", slug: "contexte" },
  { label: "Schedule", slug: "planning" },
  { label: "Join Form", slug: "join-form" },
  { label: "Participants", slug: "participants" },
>>>>>>> main
];

function formatDate(date: string) {
  if (!date) return "Non précisée";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Non précisée";
  }

  return parsedDate.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(date: string) {
  if (!date) return "--:--";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "--:--";
  }

  return parsedDate.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EventNavBar() {
  const pathname = usePathname();
  const { event, eventId, loading, error } = useEventDetails();

  const basePath = `/admin/events/${eventId}`;

  if (loading) {
    return (
      <header className={styles.header}>
        <p>Chargement de l'événement...</p>
      </header>
    );
  }

  if (error || !event) {
    return (
      <header className={styles.header}>
        <p>{error || "Événement introuvable."}</p>

        <Link href="/admin/events" className={styles.backLink}>
          ← Tous les événements
        </Link>
      </header>
    );
  }

  const [event, setEvent] = useState<Event | null>(null);

  useEffect(() => {
    let active = true;
    eventService
      .getEventById(Number(params.id))
      .then((data) => {
        if (active) setEvent(data);
      })
      .catch(() => {
        if (active) setEvent(null);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  const date = event
    ? new Date(event.startsAt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })
    : "—";
  const hours = event ? `${event.startsAt.slice(11, 16)} – ${event.endsAt.slice(11, 16)}` : "—";

  return (
    <header className={styles.header}>
      <Link href="/admin/events" className={styles.backLink}>
        ← Tous les événements
      </Link>

      <div className={styles.eventInfo}>
<<<<<<< HEAD
        <span className={styles.category}>
          {event.categorie}
        </span>
=======
        <span className={styles.category}>{event?.categorie}</span>
>>>>>>> main

        <span className={styles.status}>
          <span className={styles.statusDot} />
          {event?.status}
        </span>
      </div>

   
      <h1 className={styles.title}>{event?.title ?? "Event"}</h1>

      <div className={styles.metadata}>
        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>DATE</span>
          <span className={styles.metadataValue}>{date}</span>
        </div>

  
        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>HOURS</span>
          <span className={styles.metadataValue}>{hours}</span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>LOCATION</span>
          <span className={styles.metadataValue}>{event?.location ?? "—"}</span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>CAPACITY</span>
          <span className={styles.metadataValue}>
            {event?.capacity ?? "—"} seats
          </span>
        </div>
      </div>

      <nav className={styles.tabs}>
        {tabs.map((tab) => {
          const href = `${basePath}/${tab.slug}`;

          const active =
            pathname === href ||
            pathname.startsWith(`${href}/`);

          return (
            <Link
              key={tab.slug}
              href={href}
              className={`${styles.tab} ${
                active ? styles.activeTab : ""
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
