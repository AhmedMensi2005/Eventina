
export const instant = false;

import type { ReactNode } from "react";

import EventNavBar from "@/features/event_management/event_layout/EventNavBar";
import EventSideBar from "@/features/event_management/event_layout/EventSideBar";
import { EventDetailsProvider } from "@/features/event_management/event_layout/EventDetailsProvider";

import styles from "./layout.module.css";

export default function EventDetailsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <EventDetailsProvider>
      <div className={styles.layout}>
        <EventNavBar />

        <div className={styles.content}>
          <div className={styles.mainContent}>
            {children}
          </div>

          <EventSideBar />
        </div>
      </div>
    </EventDetailsProvider>
  );
}
