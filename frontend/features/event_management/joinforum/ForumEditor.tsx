
"use client";

import { useState } from "react";
import {
  createQuestion,
  updateQuestion,
  deleteQuestion,
  type JoinQuestionDraft,
  type QuestionInputType,
} from "@/services/joinForm.service";
import styles from "./ForumEditor.module.css";

interface ForumEditorProps {
  questions: JoinQuestionDraft[];
  setQuestions: (questions: JoinQuestionDraft[]) => void;
  eventId: number;
  onCancel: () => void;
  onSaved: (savedQuestions: JoinQuestionDraft[]) => void;
}

const inputTypes: { value: QuestionInputType; label: string }[] = [
  { value: "TEXT", label: "Short text" },
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone number" },
  { value: "NUMBER", label: "Number" },
  { value: "TEXTAREA", label: "Long text" },
  { value: "DROPDOWN", label: "Dropdown" },
  { value: "SINGLE_CHOICE", label: "Single choice" },
  { value: "MULTIPLE_CHOICE", label: "Multiple choice" },
  { value: "CHECKBOX", label: "Checkbox" },
  { value: "DATE", label: "Date" },
];

const usesOptions = (type: QuestionInputType) =>
  ["DROPDOWN", "SINGLE_CHOICE", "MULTIPLE_CHOICE"].includes(type);

export default function ForumEditor({
  questions,
  setQuestions,
  eventId,
  onCancel,
  onSaved,
}: ForumEditorProps) {
  const [originalQuestions] = useState<JoinQuestionDraft[]>(questions);
  const [draftQuestions, setDraftQuestions] =
    useState<JoinQuestionDraft[]>(questions);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [content, setContent] = useState("");
  const [type, setType] =
    useState<JoinQuestionDraft["type"]>("EVENT_SPECIFIC");
  const [inputType, setInputType] =
    useState<QuestionInputType>("TEXT");
  const [required, setRequired] = useState(true);
  const [placeholder, setPlaceholder] = useState("");
  const [helpText, setHelpText] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const startAdding = () => {
    setEditingId(-1);
    setContent("");
    setType("EVENT_SPECIFIC");
    setInputType("TEXT");
    setRequired(true);
    setPlaceholder("");
    setHelpText("");
    setOptionsText("");
    setError("");
  };

  const startEditing = (question: JoinQuestionDraft) => {
    if (question.type === "DEFAULT") {
      const confirmed = window.confirm(
        "This default question is shared across events. Editing it will affect every event using it. Continue?"
      );

      if (!confirmed) return;
    }

    setEditingId(question.id);
    setContent(question.content);
    setType(question.type);
    setInputType(question.inputType);
    setRequired(question.required);
    setPlaceholder(question.placeholder);
    setHelpText(question.helpText);
    setOptionsText(question.options.join("\n"));
    setError("");
  };

  const cancelQuestionEdit = () => {
    setEditingId(null);
    setContent("");
    setError("");
  };

  const saveQuestionDraft = () => {
    if (!content.trim()) {
      setError("Please enter a question.");
      return;
    }

    const options = optionsText
      .split("\n")
      .map((option) => option.trim())
      .filter(Boolean);

    if (usesOptions(inputType) && options.length < 2) {
      setError("Please add at least two options.");
      return;
    }

    const questionData = {
      content: content.trim(),
      type,
      event: type === "EVENT_SPECIFIC" ? { id: eventId } : null,
      inputType,
      required,
      placeholder: placeholder.trim(),
      helpText: helpText.trim(),
      options,
    };

    if (editingId === -1) {
      const newQuestion: JoinQuestionDraft = {
        ...questionData,
        id: -Date.now(),
        order: draftQuestions.length,
      };

      setDraftQuestions((current) => [...current, newQuestion]);
    } else {
      setDraftQuestions((current) =>
        current.map((question) =>
          question.id === editingId
            ? { ...question, ...questionData }
            : question
        )
      );
    }

    cancelQuestionEdit();
  };

  const removeQuestion = (question: JoinQuestionDraft) => {
    if (question.type === "DEFAULT") {
      const confirmed = window.confirm(
        "This default question is shared across events. Deleting it will affect every event using it. Continue?"
      );

      if (!confirmed) return;
    }

    setDraftQuestions((current) =>
      current.filter((item) => item.id !== question.id)
    );
  };

  const saveAllChanges = async () => {
    try {
      setSaving(true);
      setError("");

      const deletedQuestions = originalQuestions.filter(
        (original) =>
          !draftQuestions.some((draft) => draft.id === original.id)
      );

      const savedQuestions: JoinQuestionDraft[] = [];

      for (const question of deletedQuestions) {
        await deleteQuestion(question.id);
      }

      for (const draft of draftQuestions) {
        if (draft.id < 0) {
          const created = await createQuestion(
            draft.content,
            draft.type,
            eventId
          );

          savedQuestions.push({
            ...draft,
            ...created,
          });

          continue;
        }

        const original = originalQuestions.find(
          (question) => question.id === draft.id
        );

        if (
          original &&
          (original.content !== draft.content ||
            original.type !== draft.type)
        ) {
          const updated = await updateQuestion(
            draft.id,
            draft.content,
            draft.type,
            eventId
          );

          savedQuestions.push({
            ...draft,
            ...updated,
          });
        } else {
          savedQuestions.push(draft);
        }
      }

      // Keep the extended configuration in frontend state.
      setQuestions(savedQuestions);
onSaved(savedQuestions);
    } catch (err) {
      console.error("Failed to save join form:", err);
      setError(
        "Unable to save all changes. Some changes may already have been saved. Please reload the form before trying again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.editor}>
      <div className={styles.header}>
        <div>
          <h2>Edit registration form</h2>
          <p>Configure the questions attendees will answer.</p>
        </div>

        <button
          type="button"
          className={styles.addButton}
          onClick={startAdding}
          disabled={saving || editingId !== null}
        >
          + Add question
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.questionList}>
        {draftQuestions.length === 0 && editingId !== -1 ? (
          <p className={styles.emptyState}>
            No questions yet. Add your first question.
          </p>
        ) : (
          draftQuestions.map((question) => (
            <article key={question.id} className={styles.questionCard}>
              <div className={styles.questionInfo}>
                <span className={styles.questionType}>
                  {question.type === "DEFAULT"
                    ? "Default question"
                    : "Event-specific question"}
                </span>

                <p>{question.content}</p>

                <span className={styles.questionMeta}>
                  {inputTypes.find(
                    (item) => item.value === question.inputType
                  )?.label}{" "}
                  · {question.required ? "Required" : "Optional"}
                </span>
              </div>

              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={() => startEditing(question)}
                  disabled={saving || editingId !== null}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className={styles.deleteButton}
                  onClick={() => removeQuestion(question)}
                  disabled={saving || editingId !== null}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {editingId !== null && (
        <div className={styles.questionForm}>
          <h3>{editingId === -1 ? "New question" : "Edit question"}</h3>

          <div className={styles.fieldGroup}>
            <label htmlFor="question-content">Question</label>
            <input
              id="question-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="e.g. What is your full name?"
            />
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="question-input-type">Input type</label>
            <select
              id="question-input-type"
              value={inputType}
              onChange={(event) =>
                setInputType(event.target.value as QuestionInputType)
              }
            >
              {inputTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="question-category">Question category</label>
            <select
              id="question-category"
              value={type}
              onChange={(event) =>
                setType(event.target.value as JoinQuestionDraft["type"])
              }
            >
              <option value="EVENT_SPECIFIC">Event-specific</option>
              <option value="DEFAULT">Default (shared across events)</option>
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="question-placeholder">Placeholder</label>
            <input
              id="question-placeholder"
              value={placeholder}
              onChange={(event) => setPlaceholder(event.target.value)}
              placeholder="e.g. Enter your full name"
            />
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="question-help">Help text</label>
            <textarea
              id="question-help"
              value={helpText}
              onChange={(event) => setHelpText(event.target.value)}
              placeholder="Explain what attendees should enter..."
              rows={2}
            />
          </div>

          {usesOptions(inputType) && (
            <div className={styles.fieldGroup}>
              <label htmlFor="question-options">
                Answer options (one per line)
              </label>
              <textarea
                id="question-options"
                value={optionsText}
                onChange={(event) => setOptionsText(event.target.value)}
                placeholder={"Student\nProfessional\nOther"}
                rows={4}
              />
            </div>
          )}

          <label className={styles.requiredToggle}>
            <input
              type="checkbox"
              checked={required}
              onChange={(event) => setRequired(event.target.checked)}
            />
            This question is required
          </label>

          <div className={styles.formActions}>
            <button type="button" onClick={cancelQuestionEdit}>
              Cancel
            </button>

            <button
              type="button"
              className={styles.saveButton}
              onClick={saveQuestionDraft}
            >
              Done
            </button>
          </div>
        </div>
      )}

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={onCancel}
          disabled={saving}
        >
          Cancel changes
        </button>

        <button
          type="button"
          className={styles.saveButton}
          onClick={saveAllChanges}
          disabled={saving || editingId !== null}
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>

      <p className={styles.persistenceNote}>
        Advanced question settings are currently held in frontend state.
        They will become persistent after the backend supports them.
      </p>
    </section>
  );
}
