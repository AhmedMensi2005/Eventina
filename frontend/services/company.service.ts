import api from "@/services/api";
import type { CompanyDetails, CompanyProfileData } from "@/features/admin/company/companyProfile.types";

export async function getCompanyProfile(): Promise<CompanyProfileData> {
  const response = await api.get<CompanyProfileData>("/api/company/profile");
  return response.data;
}

export async function updateCompanyProfile(details: CompanyDetails): Promise<CompanyProfileData> {
  const response = await api.put<CompanyProfileData>("/api/company/profile", details);
  return response.data;
}
