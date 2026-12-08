export const instant = false;

import { Suspense } from "react";
import EventDashboard from "@/features/event_management/dashboard/EventDashboard";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p role="status">Loading dashboard...</p>}>
      <EventDashboard />
    </Suspense>
  );
}
