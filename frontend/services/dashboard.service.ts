import api from "@/services/api";
import type { EventDashboardData } from "@/features/event_management/dashboard/dashboard.types";

export async function getEventDashboard(eventId: number): Promise<EventDashboardData> {
  const response = await api.get<EventDashboardData>(`/api/events/${eventId}/dashboard`);
  return response.data;
}
