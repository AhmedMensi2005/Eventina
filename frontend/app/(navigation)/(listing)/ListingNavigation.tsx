"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import navbar from "@/features/admin/navbar/AdminNavbar.module.css";
import styles from "./layout.module.css";

function NavigationLinks({ pathname }: { pathname?: string }) {
  const eventsActive = pathname === "/events" || pathname?.startsWith("/events/");
  const companyActive = pathname === "/company" || pathname?.startsWith("/company/");

  return (
    <nav className={styles.navigation} aria-label="Public navigation">
      <Link href="/events" className={eventsActive ? styles.discover : navbar.navLink}
        aria-current={pathname === "/events" ? "page" : eventsActive ? "location" : undefined}>Events</Link>
      <Link href="/company" className={companyActive ? styles.discover : navbar.navLink}
        aria-current={companyActive ? (pathname === "/company" ? "page" : "location") : undefined}>Organizations</Link>
      <a href="#about" className={navbar.navLink}>About</a>
    </nav>
  );
}

export function ListingNavigationFallback() {
  return <NavigationLinks />;
}

export default function ListingNavigation() {
  return <NavigationLinks pathname={usePathname()} />;
}
