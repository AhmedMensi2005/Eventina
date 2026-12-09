"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import styles from "./EventPage.module.css";

const tabs = [
  { label: "Context", path: "contexte" },
  { label: "Schedule", path: "planning" },
  { label: "Registration", path: "join-form" },
];

export default function ParticipantEventNav() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();

  return (
    <nav className={styles.tabs} aria-label="Event sections">
      {tabs.map((tab) => {
        const href = `/events/${params.id}/${tab.path}`;
        const active = pathname === href;

        return (
          <Link
            key={tab.path}
            href={href}
            aria-current={active ? "page" : undefined}
            className={active ? `${styles.tab} ${styles.tabActive}` : styles.tab}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
