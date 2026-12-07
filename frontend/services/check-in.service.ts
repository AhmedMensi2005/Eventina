import axios from "axios";
import api from "./api";
import type { Attendance, AttendanceStats, CheckInPage, CheckInRequest, TicketVerification } from "../types/check-in";

const messages: Record<string, string> = {
  INVALID_REQUEST: "Check the ticket code and try again.",
  INVALID_TICKET: "Invalid or nonexistent ticket. Use the admission code, not the ticket-page link.",
  WRONG_EVENT: "This ticket belongs to another event.",
  REGISTRATION_NOT_APPROVED: "This registration has not been approved.",
  TICKET_REVOKED: "This ticket has been cancelled or revoked.",
  ALREADY_CHECKED_IN: "This ticket has already been used.",
  FORBIDDEN: "You are not authorized to manage attendance for this event.",
  UNAUTHENTICATED: "Your session has expired. Sign in again.",
  EVENT_NOT_FOUND: "This event could not be found.",
};

export class CheckInError extends Error {
  constructor(public readonly code: string, public readonly checkIn: Attendance | null = null) {
    super(messages[code] ?? "Unable to reach the attendance service. Please try again.");
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
function attendance(value: unknown): value is Attendance {
  return record(value) && typeof value.id === "number" && typeof value.checkedInAt === "string" &&
    Number.isFinite(Date.parse(value.checkedInAt)) && ["QR_SCAN", "MANUAL_CODE"].includes(String(value.method)) &&
    record(value.performedBy) && typeof value.performedBy.id === "number" && typeof value.performedBy.fullName === "string";
}
function verification(value: unknown): value is TicketVerification {
  if (!record(value) || !record(value.participant)) return false;
  const p = value.participant;
  return [value.eventId, value.ticketId, value.registrationId, p.id].every((id) => typeof id === "number" && Number.isSafeInteger(id) && id > 0) &&
    [p.firstName, p.lastName, p.fullName, value.registeredAt].every((field) => typeof field === "string") &&
    (p.email == null || typeof p.email === "string") &&
    ["PENDING", "CONFIRMED", "CANCELLED"].includes(String(value.registrationStatus)) &&
    ((value.ticketStatus === "VALID" && value.registrationStatus === "CONFIRMED" && value.checkIn === null) ||
      (value.ticketStatus === "CHECKED_IN" && attendance(value.checkIn)));
}
function parse<T>(value: unknown, valid: (value: unknown) => value is T): T {
  if (!valid(value)) throw new CheckInError("INVALID_RESPONSE");
  return value;
}
async function request<T>(run: () => Promise<T>): Promise<T> {
  try { return await run(); } catch (error) {
    if (error instanceof CheckInError) throw error;
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) throw new CheckInError("UNAUTHENTICATED");
      if (error.response?.status === 403) throw new CheckInError("FORBIDDEN");
      const body: unknown = error.response?.data;
      if (record(body) && typeof body.code === "string" && body.code in messages) {
        throw new CheckInError(body.code, attendance(body.checkIn) ? body.checkIn : null);
      }
    }
    throw new CheckInError("SERVICE_ERROR");
  }
}
function endpoint(eventId: number) {
  if (!Number.isSafeInteger(eventId) || eventId < 1) throw new CheckInError("INVALID_REQUEST");
  return `/api/events/${eventId}/check-ins`;
}
export const checkInService = {
  async verify(eventId: number, input: CheckInRequest, signal?: AbortSignal) {
    return request(async () => {
      const { data } = await api.post<unknown>(`${endpoint(eventId)}/verify`, input, { signal });
      const result = parse(data, verification);
      if (result.eventId !== eventId) throw new CheckInError("INVALID_RESPONSE");
      return result;
    });
  },
  async confirm(eventId: number, input: CheckInRequest) {
    return request(async () => {
      const { data } = await api.post<unknown>(endpoint(eventId), input);
      const result = parse(data, verification);
      if (result.eventId !== eventId || result.ticketStatus !== "CHECKED_IN") throw new CheckInError("INVALID_RESPONSE");
      return result;
    });
  },
  async list(eventId: number, page = 0, search = "", signal?: AbortSignal) {
    return request(async () => {
      const { data } = await api.get<unknown>(endpoint(eventId), { params: { page, size: 20, search }, signal });
      return parse<CheckInPage>(data, (v): v is CheckInPage => record(v) && Array.isArray(v.content) &&
        v.content.every((row) => verification(row) && row.eventId === eventId && row.ticketStatus === "CHECKED_IN") &&
        [v.page, v.size, v.totalElements, v.totalPages].every((n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0));
    });
  },
  async stats(eventId: number, signal?: AbortSignal) {
    return request(async () => {
      const { data } = await api.get<unknown>(`${endpoint(eventId)}/stats`, { signal });
      return parse<AttendanceStats>(data, (v): v is AttendanceStats => record(v) && v.eventId === eventId &&
        [v.totalEligibleParticipants, v.totalCheckedInParticipants, v.eligibleCheckedInParticipants, v.remainingEligibleParticipants]
          .every((n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0) &&
        typeof v.attendancePercentage === "number" && v.attendancePercentage >= 0 && v.attendancePercentage <= 100);
    });
  },
};
