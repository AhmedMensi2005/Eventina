import api from "@/services/api";
import type { EventDashboardData } from "@/features/event_management/dashboard/dashboard.types";
import type { CompanyDashboardData } from "@/features/admin/dashboard/companyDashboard.types";

export async function getEventDashboard(eventId: number): Promise<EventDashboardData> {
  const response = await api.get<EventDashboardData>(`/api/events/${eventId}/dashboard`);
  return response.data;
}

export async function getCompanyDashboard(): Promise<CompanyDashboardData> {
  const response = await api.get<CompanyDashboardData>("/api/company/dashboard");
  return response.data;
}
