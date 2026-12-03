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

  companyId: number | null;
  eventIds: number[];
  registrationIds: number[];
  eventsCount: number;
}

export interface UserFilters {
  role?: UserRole;
  active?: boolean;
  search?: string;
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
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
