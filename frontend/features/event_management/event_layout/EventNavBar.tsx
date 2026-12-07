

"use client"; 

import Link from "next/link"; 
import { useParams, usePathname } from "next/navigation";
import styles from "./EventNavBar.module.css"; 

// Temporary event data 
const event = {
  title: "Autumn Community Gathering",
  category: "COMMUNITY EVENT",
  status: "Published",
  date: "Tuesday, 17 November",
  hours: "18:00 – 20:30",
  location: "Main Hall",
  participants: 85,
  capacity: 120,
};


const tabs = [
  { label: "Description", slug: "description" },
  { label: "Context", slug: "contexte" },
  { label: "Schedule", slug: "planning" },
  { label: "Join Form", slug: "join-form" },
  { label: "Participants", slug: "participants" },
  { label: "Check-ins", slug: "check-ins" },
];

export default function EventNavBar() {
 
  const pathname = usePathname();

  
  const params = useParams<{ id: string }>();

  const basePath = `/admin/events/${params.id}`;
  const isCheckIns = pathname === `${basePath}/check-ins`;

  return (
    <header className={styles.header}>

      
      <Link href="/admin/events" className={styles.backLink}>
        ← All events
      </Link>

   
      {!isCheckIns && <><div className={styles.eventInfo}>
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
          <span className={styles.metadataLabel}>HOURS</span>
          <span className={styles.metadataValue}>{event.hours}</span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>LOCATION</span>
          <span className={styles.metadataValue}>{event.location}</span>
        </div>

        <div className={styles.metadataItem}>
          <span className={styles.metadataLabel}>PARTICIPANTS</span>
          <span className={styles.metadataValue}>
            {event.participants} / {event.capacity} registered
          </span>
        </div>
      </div>

   
      </>}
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

