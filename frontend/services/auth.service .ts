
import api from "./api";

// =============================
// INTERFACES
// =============================

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export type UserRole = "ADMIN" | "MANAGER" | "ORGANIZER" | "PARTICIPANT";

export interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  active: boolean;
  emailVerified: boolean;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

// =============================
// REGISTER
// =============================

export const register = async (
  data: RegisterRequest
): Promise<UserResponse> => {
  const response = await api.post<UserResponse>(
    "/api/auth/register",
    data
  );

  return response.data;
};

// =============================
// LOGIN
// =============================

export const login = async (
  data: LoginRequest
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    "/api/auth/login",
    data
  );

  localStorage.setItem(
    "access_token",
    response.data.accessToken
  );

  return response.data;
};

// =============================
// GET CURRENT USER
// =============================

export const getCurrentUser = async (): Promise<UserResponse> => {
  const response = await api.get<UserResponse>("/api/auth/me");

  return response.data;
};

// =============================
// LOGOUT
// =============================

export const logout = (navigate: (path: string) => void): void => {
  localStorage.removeItem("access_token");
  navigate("/login");
};
