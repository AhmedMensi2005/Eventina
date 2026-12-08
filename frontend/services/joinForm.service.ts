
import axios from "axios";

import api from "./api";

export interface JoinQuestion {
  id: number;
  content: string;
  type: "DEFAULT" | "EVENT_SPECIFIC";
  event: { id: number } | null;
}

export type QuestionInputType =
  | "TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "TEXTAREA"
  | "DROPDOWN"
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE"
  | "CHECKBOX"
  | "DATE";

export interface JoinQuestionDraft extends JoinQuestion {
  inputType: QuestionInputType;
  required: boolean;
  placeholder: string;
  helpText: string;
  options: string[];
  order: number;
}

export interface JoinForum {
  id: number;
  title: string;
  event: { id: number };
}

export interface AnswerSubmission {
  questionId: number;
  content: string;
}

export interface RegistrationResponse {
  id: number;
}

export const toJoinQuestionDraft = (
  question: JoinQuestion,
  order: number
): JoinQuestionDraft => ({
  ...question,
  inputType: "TEXT",
  required: true,
  placeholder: "",
  helpText: "",
  options: [],
  order,
});

// The backend represents the form as event questions, not a separate join-forum resource.
export const getJoinForumByEvent = async (
  eventId: number
): Promise<JoinForum | null> => {
  try {
    const response = await api.get<JoinForum>(
      `/join-forums/event/${eventId}`
    );

    return response.data;
  } catch (error) {
    // A missing forum is expected until one is configured for the event.
    // Some backend versions also answer 500 instead of 404 in that case.
    if (
      axios.isAxiosError(error) &&
      (error.response?.status === 404 ||
        error.response?.status === 500)
    ) {
      return null;
    }

    throw error;
  }
};

export const getQuestionsByEvent = async (
  eventId: number
): Promise<JoinQuestionDraft[]> =>
  (await api.get<JoinQuestion[]>(`/questions/event/${eventId}`)).data.map(toJoinQuestionDraft);

export const createQuestion = async (
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => (await api.post<JoinQuestion>("/questions", {
  content, type, event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
})).data;

export const updateQuestion = async (
  questionId: number,
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => (await api.put<JoinQuestion>(`/questions/${questionId}`, {
  content, type, event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
})).data;

export const deleteQuestion = async (
  questionId: number
): Promise<void> => {
  await api.delete(`/questions/${questionId}`);
};

export const submitRegistrationAnswers = async (
  registrationId: number,
  answers: AnswerSubmission[]
): Promise<string> =>
  (await api.post<string>(`/api/answers/registration/${registrationId}`, answers)).data;

export const createRegistration = async (
  eventId: number
): Promise<RegistrationResponse> => {
  const response = await api.post<RegistrationResponse>("/api/registrations", null, {
    params: { eventId },
  });
  return response.data;
};

/** Use the authenticated participant and the ID returned by registration creation. */
export async function submitEventRegistration(eventId: number, answers: AnswerSubmission[]): Promise<string> {
  const registration = await createRegistration(eventId);
  return submitRegistrationAnswers(registration.id, answers);
}
