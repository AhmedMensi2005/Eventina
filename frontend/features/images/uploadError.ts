import axios from "axios";
import { IMAGE_LIMITS } from "./imageFile";

// The backend explains why a picture was refused; show its message.
export function uploadErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    const status = error.response?.status;
    if (status === 401) return "Your session has expired. Please sign in again.";
    if (status === 403) return "You are not allowed to change this picture.";
    if (status === 413) return `The file is too big (${IMAGE_LIMITS}).`;
    if (error.response?.data?.message) return error.response.data.message;
  }
  return `The picture could not be saved (${IMAGE_LIMITS}).`;
}
