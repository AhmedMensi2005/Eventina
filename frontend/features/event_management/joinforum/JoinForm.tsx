
"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getJoinForumByEvent,
  getQuestionsByEvent,
  submitRegistrationAnswers,
  type JoinQuestionDraft,
  type JoinForum,
  toJoinQuestionDraft,
} from "@/services/joinForm.service";

import ForumEditor from "./ForumEditor";
import styles from "./JoinForm.module.css";

interface JoinFormProps {
  eventId: number;
}

type AnswerValue = string | string[];

const TEST_REGISTRATION_ID = 1; // Temporary: replace with the real registration ID later.

export default function JoinForm({ eventId }: JoinFormProps) {
  const [forum, setForum] = useState<JoinForum | null>(null);
  const [questions, setQuestions] = useState<JoinQuestionDraft[]>([]);
  const [draftQuestions, setDraftQuestions] = useState<JoinQuestionDraft[]>([]);

  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({});

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Load the join form and its questions.
  const fetchJoinForm = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError("");

      const [forumData, questionsData] = await Promise.all([
        getJoinForumByEvent(eventId),
        getQuestionsByEvent(eventId),
      ]);

      const configuredQuestions = questionsData.map((question, index) =>
        toJoinQuestionDraft(question, index)
      );

      setForum(forumData);
      setQuestions(configuredQuestions);
      setDraftQuestions(configuredQuestions);
    } catch (err) {
      console.error("Failed to load join form:", err);
      setLoadError("Unable to load the join form. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!eventId || Number.isNaN(eventId)) {
      setLoading(false);
      setLoadError("Invalid event ID.");
      return;
    }

    void fetchJoinForm();
  }, [eventId, fetchJoinForm]);

  // Update a text, textarea, dropdown or radio answer.
  const updateAnswer = (questionId: number, value: AnswerValue) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: value,
    }));

    setSubmitError("");
    setSuccess("");
  };

  // Toggle an option inside a multiple-choice answer.
  const toggleMultipleChoice = (
    questionId: number,
    option: string,
    checked: boolean
  ) => {
    const currentValue = answers[questionId];
    const currentOptions = Array.isArray(currentValue) ? currentValue : [];

    const updatedOptions = checked
      ? [...currentOptions, option]
      : currentOptions.filter((item) => item !== option);

    updateAnswer(questionId, updatedOptions);
  };

  // Admin form editing.
  const startEditing = () => {
    setDraftQuestions(questions);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftQuestions(questions);
    setIsEditing(false);
  };

  const handleSaved = (savedQuestions: JoinQuestionDraft[]) => {
    setQuestions(savedQuestions);
    setDraftQuestions(savedQuestions);
    setAnswers({});
    setIsEditing(false);
  };

  // Submit participant answers to Spring Boot.
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSubmitError("");
    setSuccess("");

    // Validate required questions.
    const unansweredQuestion = questions.find((question) => {
      if (!question.required) return false;

      const answer = answers[question.id];

      if (Array.isArray(answer)) {
        return answer.length === 0;
      }

      return !answer || !answer.trim();
    });

    if (unansweredQuestion) {
      setSubmitError(
        `Please answer the required question: ${unansweredQuestion.content}`
      );
      return;
    }

    setSubmitting(true);

    try {
      const answerList = questions.map((question) => {
        const answer = answers[question.id];

        return {
          questionId: question.id,
          content: Array.isArray(answer)
            ? JSON.stringify(answer)
            : answer ?? "",
        };
      });

      await submitRegistrationAnswers(
        TEST_REGISTRATION_ID,
        answerList
      );

      setSuccess("Your answers have been submitted successfully!");
    } catch (err) {
      console.error("Failed to submit answers:", err);
      setSubmitError(
        "Failed to submit your answers. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Render the correct input for each question.
  const renderQuestionField = (question: JoinQuestionDraft) => {
    const questionId = question.id;
    const currentAnswer = answers[questionId];

    const commonProps = {
      id: `question-${questionId}`,
      name: `question-${questionId}`,
      placeholder: question.placeholder || "Your answer",
      required: question.required,
    };

    switch (question.inputType) {
      case "TEXTAREA":
        return (
          <textarea
            {...commonProps}
            rows={4}
            className={styles.fieldInput}
            value={typeof currentAnswer === "string" ? currentAnswer : ""}
            onChange={(e) => updateAnswer(questionId, e.target.value)}
          />
        );

      case "DROPDOWN":
        return (
          <select
            {...commonProps}
            className={styles.fieldInput}
            value={typeof currentAnswer === "string" ? currentAnswer : ""}
            onChange={(e) => updateAnswer(questionId, e.target.value)}
          >
            <option value="" disabled>
              Select an option
            </option>

            {question.options.map((option, index) => (
              <option key={`${questionId}-${index}`} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case "SINGLE_CHOICE":
        return (
          <div className={styles.choiceGroup}>
            {question.options.map((option, index) => (
              <label
                key={`${questionId}-${index}`}
                className={styles.choiceOption}
              >
                <input
                  type="radio"
                  name={commonProps.name}
                  value={option}
                  checked={currentAnswer === option}
                  required={question.required}
                  onChange={() => updateAnswer(questionId, option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case "MULTIPLE_CHOICE":
        return (
          <div className={styles.choiceGroup}>
            {question.options.map((option, index) => {
              const selectedOptions = Array.isArray(currentAnswer)
                ? currentAnswer
                : [];

              return (
                <label
                  key={`${questionId}-${index}`}
                  className={styles.choiceOption}
                >
                  <input
                    type="checkbox"
                    checked={selectedOptions.includes(option)}
                    onChange={(e) =>
                      toggleMultipleChoice(
                        questionId,
                        option,
                        e.target.checked
                      )
                    }
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        );

      case "CHECKBOX":
        if (question.options.length > 0) {
          return (
            <div className={styles.choiceGroup}>
              {question.options.map((option, index) => {
                const selectedOptions = Array.isArray(currentAnswer)
                  ? currentAnswer
                  : [];

                return (
                  <label
                    key={`${questionId}-${index}`}
                    className={styles.choiceOption}
                  >
                    <input
                      type="checkbox"
                      checked={selectedOptions.includes(option)}
                      onChange={(e) =>
                        toggleMultipleChoice(
                          questionId,
                          option,
                          e.target.checked
                        )
                      }
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          );
        }

        return (
          <label className={styles.choiceOption}>
            <input
              type="checkbox"
              checked={currentAnswer === "true"}
              onChange={(e) =>
                updateAnswer(
                  questionId,
                  e.target.checked ? "true" : ""
                )
              }
            />
            <span>{question.content}</span>
          </label>
        );

      default: {
        const inputType =
          question.inputType === "EMAIL" ||
          question.inputType === "PHONE" ||
          question.inputType === "NUMBER" ||
          question.inputType === "DATE"
            ? question.inputType.toLowerCase()
            : "text";

        return (
          <input
            {...commonProps}
            type={inputType}
            className={styles.fieldInput}
            value={typeof currentAnswer === "string" ? currentAnswer : ""}
            onChange={(e) => updateAnswer(questionId, e.target.value)}
          />
        );
      }
    }
  };

  if (loading) {
    return (
      <main className={styles.container}>
        <p>Loading join form...</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className={styles.container}>
        <p className={styles.error}>{loadError}</p>

        <button
          type="button"
          onClick={() => void fetchJoinForm()}
        >
          Try again
        </button>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      {isEditing ? (
        <ForumEditor
          questions={draftQuestions}
          setQuestions={setDraftQuestions}
          eventId={eventId}
          onCancel={cancelEditing}
          onSaved={handleSaved}
        />
      ) : (
        <>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>EVENT MANAGEMENT</p>
              <h1>Join Form</h1>
              <p className={styles.subtitle}>
                Manage the questions attendees answer when joining your event.
              </p>
            </div>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={startEditing}
            >
              Edit form
            </button>
          </header>

          <section className={styles.preview}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>{forum?.title ?? "Registration form"}</h2>
                <p>Complete the form below to register for this event.</p>
              </div>

              <span className={styles.questionCount}>
                {questions.length}{" "}
                {questions.length === 1 ? "question" : "questions"}
              </span>
            </div>

            {questions.length === 0 ? (
              <p className={styles.emptyState}>
                No registration questions have been added yet.
              </p>
            ) : (
              <form
                className={styles.questionList}
                onSubmit={handleSubmit}
              >
                {questions.map((question) => (
                  <div
                    key={question.id}
                    className={styles.questionField}
                  >
                    {question.inputType !== "CHECKBOX" && (
                      <label
                        htmlFor={`question-${question.id}`}
                        className={styles.fieldLabel}
                      >
                        {question.content}

                        {question.required && (
                          <span className={styles.requiredMark}>*</span>
                        )}
                      </label>
                    )}

                    {renderQuestionField(question)}

                    {question.helpText && (
                      <p className={styles.fieldHelp}>
                        {question.helpText}
                      </p>
                    )}
                  </div>
                ))}

                {submitError && (
                  <p className={styles.error}>{submitError}</p>
                )}

                {success && <p>{success}</p>}

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Answers"}
                </button>
              </form>
            )}
          </section>
        </>
      )}
    </main>
  );
}
