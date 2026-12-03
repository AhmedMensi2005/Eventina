export type RegistrationStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

export type QuestionCategory = "DEFAULT" | "EVENT_SPECIFIC";

export interface ParticipantAnswer {
  questionId: number;
  question: string;
  questionType: QuestionCategory;
  content: string | string[];
}

export interface Participant {
  registrationId: number;
  eventId: number;
  firstName: string;
  lastName: string;
  email: string;
  registeredAt: string;
  status: RegistrationStatus;
  answers: ParticipantAnswer[];
}

export const registrationStatusLabels: Record<RegistrationStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Accepted",
  CANCELLED: "Cancelled",
};
