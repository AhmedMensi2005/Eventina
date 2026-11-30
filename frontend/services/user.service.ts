
import api from "./api";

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
  eventsCount: number;
}

export interface UserFilters {
  role?: UserRole;
  active?: boolean;
  search?: string;
}

// GET /users?role=MANAGER&active=true&search=camille
export const getUsers = async (
  filters?: UserFilters
): Promise<User[]> => {
  const response = await api.get<User[]>("/users", {
    params: filters,
  });

  return response.data;
};

// GET /users/{id}
export const getUserById = async (
  userId: number
): Promise<User> => {
  const response = await api.get<User>(`/users/${userId}`);

  return response.data;
};

// PATCH /users/{id}/active
export const updateUserActive = async (
  userId: number,
  active: boolean
): Promise<User> => {
  const response = await api.patch<User>(
    `/users/${userId}/active`,
    { active }
  );

  return response.data;
};
