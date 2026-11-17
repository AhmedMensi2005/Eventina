
import type { ReactNode } from "react";
import { Suspense } from "react";
import EventNavBar from "@/features/event_management/event_layout/EventNavBar";
import EventSideBar from "@/features/event_management/event_layout/EventSideBar";

export default function EventDetailsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--color-bg)",
      }}
    >
      <Suspense fallback={null}>
        <EventNavBar />
      </Suspense>

      <div
        style={{
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) 20rem",
  gap: "var(--space-3)",
  padding: "var(--space-3) var(--space-4)",
  alignItems: "start",
  minHeight: "calc(100vh - 20rem)",
}}
      >
        <main>{children}</main>
        <EventSideBar />
      </div>
    </div>
  );
}
