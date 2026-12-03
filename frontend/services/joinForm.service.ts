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

const toJoinQuestionDraft = (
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

const toQuestionPayload = (
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Omit<JoinQuestion, "id"> => ({
  content,
  type,
  event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
});

// The backend has no separate join-forum resource; the form is the event's questions.
export const getJoinForumByEvent = async (
  eventId: number
): Promise<JoinForum> => ({
  id: eventId,
  title: "Registration form",
  event: { id: eventId },
});

export const getQuestionsByEvent = async (
  eventId: number
): Promise<JoinQuestionDraft[]> => {
  const response = await api.get<JoinQuestion[]>(`/questions/event/${eventId}`);
  return response.data.map(toJoinQuestionDraft);
};

export const createQuestion = async (
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => {
  const response = await api.post<JoinQuestion>(
    "/questions",
    toQuestionPayload(content, type, eventId)
  );
  return response.data;
};

export const updateQuestion = async (
  questionId: number,
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => {
  const response = await api.put<JoinQuestion>(
    `/questions/${questionId}`,
    toQuestionPayload(content, type, eventId)
  );
  return response.data;
};

export const deleteQuestion = async (questionId: number): Promise<void> => {
  await api.delete(`/questions/${questionId}`);
};

export const createRegistration = async (
  eventId: number
): Promise<RegistrationResponse> => {
  const response = await api.post<RegistrationResponse>(
    "/api/registrations",
    null,
    { params: { eventId } }
  );
  return response.data;
};

export const submitRegistrationAnswers = async (
  registrationId: number,
  answers: AnswerSubmission[]
): Promise<string> => {
  const response = await api.post<string>(
    `/api/answers/registration/${registrationId}`,
    answers
  );
  return response.data;
};