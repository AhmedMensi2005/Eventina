
import type { ReactNode } from "react";
import { Suspense } from "react";
import EventNavBar from "@/features/event_management/event_layout/EventNavBar";
import EventSideBar from "@/features/event_management/event_layout/EventSideBar";
import styles from "./layout.module.css";

export default function EventDetailsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={styles.layout}>
      <Suspense fallback={null}>
        <EventNavBar />
      </Suspense>

      <div className={styles.content}>
        <div className={styles.mainContent}>
          {children}
        </div>

        <EventSideBar />
      </div>
    </div>
  );
}
