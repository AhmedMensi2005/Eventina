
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

// Local demo data: no API or database required.
const createDefaultQuestions = (eventId: number): JoinQuestionDraft[] => [
  {
    id: 1,
    content: "What is your full name?",
    type: "DEFAULT",
    event: null,
    inputType: "TEXT",
    required: true,
    placeholder: "Enter your full name",
    helpText: "",
    options: [],
    order: 0,
  },
  {
    id: 2,
    content: "What is your email address?",
    type: "DEFAULT",
    event: null,
    inputType: "EMAIL",
    required: true,
    placeholder: "Enter your email",
    helpText: "",
    options: [],
    order: 1,
  },
  {
    id: 3,
    content: "Why would you like to attend this event?",
    type: "EVENT_SPECIFIC",
    event: { id: eventId },
    inputType: "TEXTAREA",
    required: true,
    placeholder: "Tell us about your motivation...",
    helpText: "",
    options: [],
    order: 2,
  },
];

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

export const getJoinForumByEvent = async (
  eventId: number
): Promise<JoinForum> => ({
  id: eventId,
  title: "Registration form",
  event: { id: eventId },
});

export const getQuestionsByEvent = async (
  eventId: number
): Promise<JoinQuestionDraft[]> =>
  createDefaultQuestions(eventId);

export const createQuestion = async (
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => ({
  id: -Date.now(),
  content,
  type,
  event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
});

export const updateQuestion = async (
  questionId: number,
  content: string,
  type: JoinQuestion["type"],
  eventId: number
): Promise<JoinQuestion> => ({
  id: questionId,
  content,
  type,
  event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
});

export const deleteQuestion = async (
  _questionId: number
): Promise<void> => {};

export const submitRegistrationAnswers = async (
  _registrationId: number,
  _answers: AnswerSubmission[]
): Promise<string> => "Demo submission successful";
