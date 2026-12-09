import api from "@/services/api";

// A big photo takes longer than the default 10 seconds on a slow connection.
const UPLOAD_TIMEOUT = 60000;

function formOf(file: File) {
  const form = new FormData();
  form.append("file", file);
  return form;
}

// Both functions return the new address of the picture; null once it is removed.
export async function uploadAvatar(file: File): Promise<string | null> {
  const response = await api.put<{ avatarUrl: string | null }>("/api/users/me/avatar", formOf(file), {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: UPLOAD_TIMEOUT,
  });
  return response.data.avatarUrl;
}

export async function removeAvatar(): Promise<string | null> {
  const response = await api.delete<{ avatarUrl: string | null }>("/api/users/me/avatar");
  return response.data.avatarUrl;
}
