
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { getCurrentUser, type UserRole } from "@/services/auth.service ";
import { formatEventCategory } from "@/types/event";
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
  { label: "Context", slug: "contexte", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Join Form", slug: "join-form", roles: ["ADMIN", "MANAGER"] },
  { label: "Planning", slug: "planning", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Dashboard", slug: "dashboard", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Participants", slug: "participants", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
  { label: "Check-ins", slug: "check-ins", roles: ["ADMIN", "MANAGER", "ORGANIZER"] },
];

function formatDate(date: string) {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not specified";
  }

  return parsedDate.toLocaleDateString("en-GB", {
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

  return parsedDate.toLocaleTimeString("en-GB", {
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
        <p>Loading event...</p>
      </header>
    );
  }

  if (error || !event) {
    return (
      <header className={styles.header}>
        <p>{error || "Event not found."}</p>

        <Link href="/admin/events" className={styles.backLink}>
          ← All events
        </Link>
      </header>
    );
  }

  return (
    <header className={styles.header}>
      <Link href="/admin/events" className={styles.backLink}>
        ← All events
      </Link>

      <div className={styles.eventInfo}>
        <span className={styles.category}>
          {formatEventCategory(event.categorie)}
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
          <span className={styles.metadataLabel}>TIME</span>
          <span className={styles.metadataValue}>
            {formatTime(event.startsAt)} – {formatTime(event.endsAt)}
          </span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>LOCATION</span>
          <span className={styles.metadataValue}>
            {event.location || "Not specified"}
          </span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>CAPACITY</span>
          <span className={styles.metadataValue}>
            {event.capacity} seats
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
