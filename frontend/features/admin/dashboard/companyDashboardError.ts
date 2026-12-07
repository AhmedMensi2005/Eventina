import axios from "axios";

export function companyDashboardErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response?.status === 403) return "Only company staff can view this dashboard.";
  }
  return "Unable to load the dashboard.";
}
