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

// The answer is the whole profile, with the new logoUrl.
export async function uploadCompanyLogo(file: File): Promise<CompanyProfileData> {
  const form = new FormData();
  form.append("file", file);
  const response = await api.put<CompanyProfileData>("/api/company/profile/logo", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return response.data;
}

export async function removeCompanyLogo(): Promise<CompanyProfileData> {
  const response = await api.delete<CompanyProfileData>("/api/company/profile/logo");
  return response.data;
}
