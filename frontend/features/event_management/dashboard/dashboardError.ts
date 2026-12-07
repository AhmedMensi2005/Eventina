import axios from "axios";

export function dashboardErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response?.status === 403) return "Your account cannot view this dashboard.";
    if (error.response?.status === 404) return "This event was not found.";
  }
  return "Unable to load the dashboard.";
}
