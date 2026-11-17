"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AdminNavbar.module.css";


const navigationItems = [
  { label: "Accueil", href: "/admin" },
  { label: "Événements", href: "/admin/events" },
  { label: "Participants", href: "/admin/participants" },
  { label: "Équipe", href: "/admin/team" },
  { label: "Statistiques", href: "/admin/statistics" },
];
//use pathname fct traja3 l path li enti fih mich url bkolou
export default function AdminNavbar() {
  const pathname = usePathname();

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <Link href="/admin" className={styles.logo}>
          Eventina
        </Link>

        <nav className={styles.navigation}>
          {navigationItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" &&
                pathname.startsWith(item.href));
                //isactive traja3 true si pathname = item.href ou si pathname starts with item.href sauf pour /admin
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${
                  isActive ? styles.active : ""
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}