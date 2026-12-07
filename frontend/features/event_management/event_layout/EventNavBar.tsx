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
];

export default function EventNavBar() {
 
  const pathname = usePathname();

  
  const params = useParams<{ id: string }>();

  const basePath = `/admin/events/${params.id}`;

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
        ← All events
      </Link>

   
      <div className={styles.eventInfo}>
        <span className={styles.category}>{event?.categorie}</span>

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

        {/* Generate a Link for each tab using map() */}
        {tabs.map((tab) => {

          // Build the tab URL 
          const href = `${basePath}/${tab.slug}`;

          // Highlight Description default
          const isDefaultDescription =
            pathname === basePath && tab.slug === "description";

          // Check if the current tab should be highlighted
          const active =
            isDefaultDescription ||       // Default Description tab
            pathname === href ||          // Exact URL match
            pathname.startsWith(`${href}/`); // Nested page match

          return (
            <Link
              key={tab.slug} // Unique identifier for React's list rendering
              href={href}    // Destination URL

              // Apply activeTab  only when the tab is active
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

