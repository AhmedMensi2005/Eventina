
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getJoinForumByEvent,
  getQuestionsByEvent,
  type JoinQuestionDraft,
  type JoinForum,
  toJoinQuestionDraft,
} from "@/services/joinForm.service";
import ForumEditor from "./ForumEditor";
import styles from "./JoinForm.module.css";

interface JoinFormProps {
  eventId: number;
}

export default function JoinForm({ eventId }: JoinFormProps) {
  const [forum, setForum] = useState<JoinForum | null>(null);
  const [questions, setQuestions] = useState<JoinQuestionDraft[]>([]);
  const [draftQuestions, setDraftQuestions] = useState<JoinQuestionDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const fetchJoinForm = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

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
      setError("Unable to load the join form. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!eventId || Number.isNaN(eventId)) {
      setLoading(false);
      setError("Invalid event ID.");
      return;
    }

    void fetchJoinForm();
  }, [eventId, fetchJoinForm]);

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
    setIsEditing(false);
  };

  const renderQuestionField = (question: JoinQuestionDraft) => {
    const commonProps = {
      id: `question-${question.id}`,
      name: `question-${question.id}`,
      placeholder: question.placeholder || "Your answer",
      disabled: true,
      required: question.required,
    };

    switch (question.inputType) {
      case "TEXTAREA":
        return (
          <textarea
            {...commonProps}
            rows={4}
            className={styles.fieldInput}
          />
        );

      case "DROPDOWN":
        return (
          <select
            {...commonProps}
            className={styles.fieldInput}
            defaultValue=""
          >
            <option value="" disabled>
              Select an option
            </option>
            {question.options.map((option, index) => (
              <option key={`${question.id}-${index}`} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case "SINGLE_CHOICE":
        return (
          <div className={styles.choiceGroup}>
            {question.options.map((option, index) => (
              <label key={`${question.id}-${index}`} className={styles.choiceOption}>
                <input type="radio" name={commonProps.name} disabled />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case "MULTIPLE_CHOICE":
        return (
          <div className={styles.choiceGroup}>
            {question.options.map((option, index) => (
              <label key={`${question.id}-${index}`} className={styles.choiceOption}>
                <input type="checkbox" disabled />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case "CHECKBOX":
        return (
          <div className={styles.choiceGroup}>
            {question.options.length > 0 ? (
              question.options.map((option, index) => (
                <label key={`${question.id}-${index}`} className={styles.choiceOption}>
                  <input type="checkbox" disabled />
                  <span>{option}</span>
                </label>
              ))
            ) : (
              <label className={styles.choiceOption}>
                <input type="checkbox" disabled />
                <span>{question.content}</span>
              </label>
            )}
          </div>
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

  if (error) {
    return (
      <main className={styles.container}>
        <p className={styles.error}>{error}</p>
        <button type="button" onClick={() => void fetchJoinForm()}>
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
                {questions.length} {questions.length === 1 ? "question" : "questions"}
              </span>
            </div>

            {questions.length === 0 ? (
              <p className={styles.emptyState}>
                No registration questions have been added yet.
              </p>
            ) : (
              <div className={styles.questionList}>
                {questions.map((question) => (
                  <div key={question.id} className={styles.questionField}>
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
                      <p className={styles.fieldHelp}>{question.helpText}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
