import { isAxiosError } from "axios";

import api from "./api";
import type { User } from "./user.service";

export type InvitableRole = "MANAGER" | "ORGANIZER";

export interface InviteUserRequest {
  email: string;
  role: InvitableRole;
}

export interface InvitationResponse {
  id: number;
  email: string;
  role: InvitableRole;
  expiresAt: string;
  user: User;
}

export interface InvitationDetails {
  email: string;
  role: InvitableRole;
  companyName: string;
  invitedByName: string;
  expiresAt: string;
}

export interface AcceptInvitationRequest {
  token: string;
  firstName: string;
  lastName: string;
  password: string;
}

type ApiErrorBody = {
  detail?: unknown;
  message?: unknown;
};

/**
 * Turns an Axios failure into a message the modal can show.
 * The backend sends Spring's ProblemDetail body, whose useful text is `detail`.
 */
export function invitationErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (isAxiosError<ApiErrorBody>(error)) {
    if (error.response?.status === 500) {
      return "The invitation could not be sent. Check the mail settings and try again.";
    }

    const body = error.response?.data;
    const message = body?.detail ?? body?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (!error.response) {
      return "Unable to connect to the server. Please try again.";
    }
  }

  return fallback;
}

// POST /api/invitations
export const inviteUser = async (
  data: InviteUserRequest
): Promise<InvitationResponse> => {
  const response = await api.post<InvitationResponse>(
    "/api/invitations",
    data
  );

  return response.data;
};

// GET /api/invitations/validate?token=...
export const validateInvitation = async (
  token: string
): Promise<InvitationDetails> => {
  const response = await api.get<InvitationDetails>(
    "/api/invitations/validate",
    { params: { token } }
  );

  return response.data;
};

// POST /api/invitations/accept
export const acceptInvitation = async (
  data: AcceptInvitationRequest
): Promise<User> => {
  const response = await api.post<User>(
    "/api/invitations/accept",
    data
  );

  return response.data;
};
