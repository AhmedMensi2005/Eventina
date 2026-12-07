export type CheckInMethod = "QR_SCAN" | "MANUAL_CODE";

export interface Attendance {
  id: number;
  checkedInAt: string;
  method: CheckInMethod;
  performedBy: { id: number; fullName: string };
}

export interface TicketVerification {
  eventId: number;
  ticketId: number;
  registrationId: number;
  registrationStatus: "PENDING" | "CONFIRMED" | "CANCELLED";
  registeredAt: string;
  ticketStatus: "VALID" | "CHECKED_IN";
  participant: { id: number; firstName: string; lastName: string; fullName: string; email?: string | null };
  checkIn: Attendance | null;
}

export interface CheckInPage {
  content: TicketVerification[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface AttendanceStats {
  eventId: number;
  totalEligibleParticipants: number;
  totalCheckedInParticipants: number;
  eligibleCheckedInParticipants: number;
  remainingEligibleParticipants: number;
  attendancePercentage: number;
}

export interface CheckInRequest {
  ticketCode: string;
  method: CheckInMethod;
}
