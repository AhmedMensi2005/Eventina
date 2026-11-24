
export type ParticipantStatus = "PENDING" | "ACCEPTED" | "DECLINED";

export interface ParticipantAnswer {
  questionId: number;
  question: string;
  inputType: string;
  content: string | string[];
}

export interface Participant {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  registeredAt: string;
  status: ParticipantStatus;
  answers: ParticipantAnswer[];
}

export const mockParticipants: Participant[] = [
  {
    id: 1,
    firstName: "Ahmed",
    lastName: "Mansour",
    email: "ahmed@example.com",
    registeredAt: "2026-11-20",
    status: "PENDING",
    answers: [
      {
        questionId: 1,
        question: "What is your full name?",
        inputType: "TEXT",
        content: "Ahmed Mansour",
      },
      {
        questionId: 2,
        question: "What is your email address?",
        inputType: "EMAIL",
        content: "ahmed@example.com",
      },
      {
        questionId: 3,
        question: "Why would you like to attend this event?",
        inputType: "TEXTAREA",
        content: "I want to meet new people and discover new opportunities.",
      },
    ],
  },
  {
    id: 2,
    firstName: "Sarah",
    lastName: "Ben Ali",
    email: "sarah@example.com",
    registeredAt: "2026-11-21",
    status: "PENDING",
    answers: [
      {
        questionId: 1,
        question: "What is your full name?",
        inputType: "TEXT",
        content: "Sarah Ben Ali",
      },
      {
        questionId: 2,
        question: "What is your email address?",
        inputType: "EMAIL",
        content: "sarah@example.com",
      },
      {
        questionId: 3,
        question: "Why would you like to attend this event?",
        inputType: "TEXTAREA",
        content: "I'm interested in the workshops and networking activities.",
      },
    ],
  },
  {
    id: 3,
    firstName: "Youssef",
    lastName: "Trabelsi",
    email: "youssef@example.com",
    registeredAt: "2026-11-22",
    status: "ACCEPTED",
    answers: [
      {
        questionId: 1,
        question: "What is your full name?",
        inputType: "TEXT",
        content: "Youssef Trabelsi",
      },
      {
        questionId: 2,
        question: "What is your email address?",
        inputType: "EMAIL",
        content: "youssef@example.com",
      },
      {
        questionId: 3,
        question: "Why would you like to attend this event?",
        inputType: "TEXTAREA",
        content: "I would like to participate and share my experience.",
      },
    ],
  },
  {
    id: 4,
    firstName: "Mariem",
    lastName: "Gharbi",
    email: "mariem@example.com",
    registeredAt: "2026-11-23",
    status: "DECLINED",
    answers: [
      {
        questionId: 1,
        question: "What is your full name?",
        inputType: "TEXT",
        content: "Mariem Gharbi",
      },
      {
        questionId: 2,
        question: "What is your email address?",
        inputType: "EMAIL",
        content: "mariem@example.com",
      },
      {
        questionId: 3,
        question: "Why would you like to attend this event?",
        inputType: "TEXTAREA",
        content: "I want to learn more about the community.",
      },
    ],
  },
];
