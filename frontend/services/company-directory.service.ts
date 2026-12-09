import { isAxiosError } from "axios";
import api from "./api";

export type PublicCompany = { id: number; name: string; logoUrl?: string | null };

const COMPANY_ENDPOINT = "/api/companies/available";

export async function getPublicCompanies(): Promise<PublicCompany[]> {
  const response = await api.get<PublicCompany[]>(COMPANY_ENDPOINT);
  return response.data;
}

export async function getPublicCompany(id: number): Promise<PublicCompany | null> {
  try {
    const response = await api.get<PublicCompany>(`${COMPANY_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}
