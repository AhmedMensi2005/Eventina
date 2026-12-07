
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

export interface JoinForum {
  id: number;
  title: string;
  event: {
    id: number;
  };
}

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
): Promise<JoinQuestion[]> => {
  const response = await api.get<JoinQuestion[]>(
    `/questions/event/${eventId}`
  );

  return response.data;
};

export const createQuestion = async (
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => {
  const response = await api.post<JoinQuestion>("/questions", {
    content,
    type,
    event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
  });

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
    {
      content,
      type,
      event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
    }
  );

  return response.data;
};

export const deleteQuestion = async (
  questionId: number
): Promise<void> => {
  await api.delete(`/questions/${questionId}`);
};

export interface AnswerSubmission {
  questionId: number;
  content: string;
}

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