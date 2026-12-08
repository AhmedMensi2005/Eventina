
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { getCurrentUser, type UserRole } from "@/services/auth.service ";
import { useEventDetails } from "./EventDetailsProvider";
import styles from "./EventNavBar.module.css";

type Tab = {
  label: string;
  slug: string;
  roles: UserRole[];
};

// Organizers read and operate on assigned events but never edit their
// settings, so the join-form editor stays with admins and managers.
const tabs: Tab[] = [
  { label: "Contexte", slug: "contexte", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Join Form", slug: "join-form", roles: ["ADMIN", "MANAGER"] },
  { label: "Planning", slug: "planning", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Dashboard", slug: "dashboard", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Participants", slug: "participants", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Check-ins", slug: "check-ins", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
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

  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    getCurrentUser()
      .then((user) => setRole(user.role))
      .catch(() => setRole(null));
  }, []);

  const visibleTabs = tabs.filter((tab) => !role || tab.roles.includes(role));

  const basePath = `/admin/events/${eventId}`;

  if (loading) {
    return (
      <header className={styles.header}>
        <p>Chargement de l&apos;événement...</p>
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

  return (
    <header className={styles.header}>
      <Link href="/admin/events" className={styles.backLink}>
        ← Tous les événements
      </Link>

      <div className={styles.eventInfo}>
        <span className={styles.category}>
          {event.categorie}
        </span>

        <span className={styles.status}>
          <span className={styles.statusDot} />
          {event.status}
        </span>
      </div>

      <h1 className={styles.title}>{event.title}</h1>

      <div className={styles.metadata}>
        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>DATE</span>
          <span className={styles.metadataValue}>
            {formatDate(event.startsAt)}
          </span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>HORAIRES</span>
          <span className={styles.metadataValue}>
            {formatTime(event.startsAt)} – {formatTime(event.endsAt)}
          </span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>LIEU</span>
          <span className={styles.metadataValue}>
            {event.location || "Non précisé"}
          </span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>CAPACITÉ</span>
          <span className={styles.metadataValue}>
            {event.capacity} places
          </span>
        </div>
      </div>

      <nav className={styles.tabs}>
        {visibleTabs.map((tab) => {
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
