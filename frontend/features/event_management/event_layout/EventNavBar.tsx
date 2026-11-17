

"use client"; 

import Link from "next/link"; 
import { useParams, usePathname } from "next/navigation";
import styles from "./EventNavBar.module.css"; 

// Temporary event data 
const event = {
  title: "Rencontre communautaire d’automne",
  category: "ÉVÉNEMENT COMMUNAUTAIRE",
  status: "Publié",
  date: "Mardi 17 novembre",
  hours: "18 h 00 – 20 h 30",
  location: "Salle principale",
  participants: 85,
  capacity: 120,
};


const tabs = [
  { label: "Description", slug: "description" },
  { label: "Contexte", slug: "context" },
  { label: "Planning", slug: "planning" },
  { label: "Join Form", slug: "join-form" },
];

export default function EventNavBar() {
 
  const pathname = usePathname();

  
  const params = useParams<{ id: string }>();

  const basePath = `/admin/events/${params.id}`;

  return (
    <header className={styles.header}>

      
      <Link href="/admin/events" className={styles.backLink}>
        ← Tous les événements
      </Link>

   
      <div className={styles.eventInfo}>
        <span className={styles.category}>{event.category}</span>

        <span className={styles.status}>
       
          <span className={styles.statusDot} />
          {event.status}
        </span>
      </div>

   
      <h1 className={styles.title}>{event.title}</h1>

      
      <div className={styles.metadata}>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>DATE</span>
          <span className={styles.metadataValue}>{event.date}</span>
        </div>

  
        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>HORAIRES</span>
          <span className={styles.metadataValue}>{event.hours}</span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>LIEU</span>
          <span className={styles.metadataValue}>{event.location}</span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>PARTICIPATION</span>
          <span className={styles.metadataValue}>
            {event.participants} / {event.capacity} inscrits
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

