import axios from "axios";

export function loadErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response?.status === 403) return "Only company staff can view this page.";
  }
  return "Unable to load the company.";
}

// The backend explains why a change was refused; show its message.
export function saveErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response?.data?.message) return error.response.data.message;
  }
  return "Unable to save the company details.";
}
