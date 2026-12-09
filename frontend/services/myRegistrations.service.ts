import api from "./api";
import type { MyRegistration } from "@/types/registration";

export async function getMyRegistrations(): Promise<MyRegistration[]> {
  const response = await api.get<MyRegistration[]>("/api/registrations/me");
  return response.data;
}
