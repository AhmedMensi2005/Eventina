import api from "@/services/api";
import type { ProfileDetails, UserProfileData } from "@/features/admin/profile/userProfile.types";

const URL = "/api/users/me/profile";

export async function getUserProfile(): Promise<UserProfileData> {
  const response = await api.get<UserProfileData>(URL);
  return response.data;
}

export async function updateUserProfile(details: ProfileDetails): Promise<UserProfileData> {
  const response = await api.put<{ profile: UserProfileData; accessToken: string | null }>(URL, details);
  const { profile, accessToken } = response.data;

  // A new email comes with a new token: the old one still names the old email.
  if (accessToken) localStorage.setItem("access_token", accessToken);

  return profile;
}
