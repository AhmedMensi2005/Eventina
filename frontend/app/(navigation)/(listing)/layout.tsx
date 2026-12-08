import Link from "next/link";
import navbar from "@/features/admin/navbar/AdminNavbar.module.css";
import { Suspense } from "react";
import ListingNavigation, { ListingNavigationFallback } from "./ListingNavigation";
import SessionAction from "./SessionAction";
import styles from "./layout.module.css";

export default function ListingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.layout}>
      <header className={navbar.header} style={{ position: "sticky" }}>
        <div className={navbar.container}>
          <Link href="/" className={navbar.logo}>Eventina</Link>
          <Suspense fallback={<ListingNavigationFallback />}><ListingNavigation /></Suspense>
          <SessionAction />
        </div>
      </header>
      {children}
      <footer id="about" className={styles.footer}>
        <h2>About Us</h2>
        <p>Avec Eventina, découvrez les événements, consultez leur programme et inscrivez-vous aux rencontres qui vous intéressent.</p>
      </footer>
    </div>
  );
}

