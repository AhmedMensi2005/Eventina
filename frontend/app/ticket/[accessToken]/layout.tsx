import type { Metadata } from "next";
import styles from "@/features/ticket/Ticket.module.css";

export const metadata: Metadata = {
  title: "Your ticket | Eventina",
  description: "View your Eventina event ticket.",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
  },
  referrer: "no-referrer",
};

export default function TicketLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <header className={styles.brandHeader}>
        <span className={styles.brand}>Eventina</span>
        <span className={styles.eyebrow}>A moment to be part of.</span>
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.pageFooter}>
        Made for meaningful gatherings.
      </footer>
    </div>
  );
}
