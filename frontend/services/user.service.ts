import api from "./api";
import type { Event } from "@/types/event";

export type UserRole =
  | "ADMIN"
  | "MANAGER"
  | "ORGANIZER"
  | "PARTICIPANT";

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  active: boolean;
  emailVerified: boolean;
  createdAt: string;

  companyId: number | null;
  eventIds: number[];
  registrationIds: number[];
  eventsCount: number;
}

export type TeamSort = "name" | "role" | "events" | "created";

export interface UserFilters {
  role?: UserRole;
  active?: boolean;
  search?: string;
  sort?: TeamSort;
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  role?: UserRole;
}

// GET /api/users
export const getUsers = async (
  filters?: UserFilters
): Promise<User[]> => {
  const response = await api.get<User[]>(`/api/users`, {
    params: filters,
  });

  return response.data;
};

// GET /api/users/{id}
export const getUserById = async (
  userId: number
): Promise<User> => {
  const response = await api.get<User>(`/api/users/${userId}`);

  return response.data;
};

// PUT /api/users/{id}
export const updateUser = async (
  userId: number,
  data: UpdateUserRequest
): Promise<User> => {
  const response = await api.put<User>(
    `/api/users/${userId}`,
    data
  );

  return response.data;
};

// PATCH /api/users/{id}/active
export const updateUserActive = async (
  userId: number,
  active: boolean
): Promise<User> => {
  const response = await api.patch<User>(
    `/api/users/${userId}/active`,
    { active }
  );

  return response.data;
};

// DELETE /api/users/{id}
export const deleteUser = async (
  userId: number
): Promise<void> => {
  await api.delete(`/api/users/${userId}`);
};

// GET /api/users/{id}/assignable-events
export const getAssignableEvents = async (
  userId: number
): Promise<Event[]> => {
  const response = await api.get<Event[]>(
    `/api/users/${userId}/assignable-events`
  );

  return response.data;
};

// GET /api/users/{id}/events
export const getAssignedEvents = async (
  userId: number
): Promise<Event[]> => {
  const response = await api.get<Event[]>(
    `/api/users/${userId}/events`
  );

  return response.data;
};

// POST /api/users/{id}/events/{eventId}
export const addEventToUser = async (
  userId: number,
  eventId: number
): Promise<User> => {
  const response = await api.post<User>(
    `/api/users/${userId}/events/${eventId}`
  );

  return response.data;
};

// DELETE /api/users/{id}/events/{eventId}
export const removeEventFromUser = async (
  userId: number,
  eventId: number
): Promise<User> => {
  const response = await api.delete<User>(
    `/api/users/${userId}/events/${eventId}`
  );

  return response.data;
};
