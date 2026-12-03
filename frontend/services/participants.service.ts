import api from "@/services/api";
import type {
  Participant,
  ParticipantAnswer,
  QuestionCategory,
  RegistrationStatus,
} from "@/features/event_management/participants/participantsData";

interface RegistrationResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
  registeredAt: string;
}

interface AnswerResponse {
  questionId: number;
  question: string;
  questionType: string;
  answer: string;
}

const registrationStatuses: RegistrationStatus[] = [
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
];

const questionCategories: QuestionCategory[] = ["DEFAULT", "EVENT_SPECIFIC"];

function parseRegistrationStatus(value: string): RegistrationStatus {
  if (registrationStatuses.includes(value as RegistrationStatus)) {
    return value as RegistrationStatus;
  }

  throw new Error(
    `The backend returned an unsupported registration status: ${value}`
  );
}

function parseQuestionCategory(value: string): QuestionCategory {
  if (questionCategories.includes(value as QuestionCategory)) {
    return value as QuestionCategory;
  }

  throw new Error(
    `The backend returned an unsupported question category: ${value}`
  );
}

function parseAnswerContent(value: string): string | string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      Array.isArray(parsed) &&
      parsed.every((item) => typeof item === "string")
    ) {
      return parsed;
    }
  } catch {
    // Text answers are stored as plain strings; multiple-choice answers use JSON arrays.
  }

  return value;
}

export async function getParticipants(eventId: number): Promise<Participant[]> {
  const response = await api.get<RegistrationResponse[]>(
    `/api/registrations/event/${eventId}`
  );

  return response.data.map((registration) => ({
    registrationId: registration.id,
    eventId,
    firstName: registration.firstName,
    lastName: registration.lastName,
    email: registration.email,
    registeredAt: registration.registeredAt,
    status: parseRegistrationStatus(registration.status),
    answers: [],
  }));
}

export async function getParticipantAnswers(
  registrationId: number
): Promise<ParticipantAnswer[]> {
  const response = await api.get<AnswerResponse[]>(
    `/api/answers/registration/${registrationId}`
  );

  return response.data.map((answer) => ({
    questionId: answer.questionId,
    question: answer.question,
    questionType: parseQuestionCategory(answer.questionType),
    content: parseAnswerContent(answer.answer),
  }));
}

export async function approveRegistration(registrationId: number): Promise<void> {
  await api.post<unknown>(`/api/registrations/${registrationId}/approve`);
}

export async function declineRegistration(registrationId: number): Promise<void> {
  await api.post<unknown>(`/api/registrations/${registrationId}/decline`);
}
