
"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import type { Event, EventStatus } from "@/types/event";

import styles from "./EventModel.module.css";

type EventModelProps = {
  onClose: () => void;
  onSubmit: (eventData: Omit<Event, "id">) => void | Promise<void>;
  isSubmitting?: boolean;
  /** When provided, the modal edits this event instead of creating a new one. */
  initialEvent?: Event;
};

// Returns the local date as YYYY-MM-DD.
const getLocalDateString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Compare deux dates et heures locales.
const isDateTimeBefore = (
  date1: string,
  time1: string,
  date2: string,
  time2: string
): boolean => {
  return `${date1}T${time1}` < `${date2}T${time2}`;
};

const CATEGORIES = [
  "Technology",
  "Training",
  "Business",
  "Culture",
  "Sport",
  "Other",
];

const toDatePart = (value?: string | null): string =>
  value ? value.slice(0, 10) : "";

const toTimePart = (value?: string | null): string =>
  value ? value.slice(11, 16) : "";

function buildFormState(event?: Event) {
  const objectives = event?.objectives ?? [];

  return {
    title: event?.title ?? "",
    description: event?.description ?? "",
    whyMeet: event?.whyMeet ?? "",

    objectives: [0, 1, 2].map((index) => ({
      title: objectives[index]?.title ?? "",
      description: objectives[index]?.description ?? "",
    })),

    categorie: event?.categorie ?? "",
    location: event?.location ?? "",
    imageUrl: event?.imageUrl || "/images/eventina-logo.svg",

    // Dates and times are edited separately for a simpler selection.
    startsDate: toDatePart(event?.startsAt),
    startsTime: toTimePart(event?.startsAt),
    endsDate: toDatePart(event?.endsAt),
    endsTime: toTimePart(event?.endsAt),

    capacity: String(event?.capacity ?? 30),
    status: (event?.status ?? "DRAFT") as EventStatus,
    privacy: (event?.privacy ?? "PUBLIC") as Event["privacy"],
  };
}

export default function EventModel({
  onClose,
  onSubmit,
  isSubmitting = false,
  initialEvent,
}: EventModelProps) {
  const isEditing = Boolean(initialEvent);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState(() =>
    buildFormState(initialEvent)
  );

  const today = getLocalDateString();

  // Update objectives.
  const handleObjectiveChange = (
    index: number,
    field: "title" | "description",
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      objectives: previous.objectives.map((objective, currentIndex) =>
        currentIndex === index
          ? { ...objective, [field]: value }
          : objective
      ),
    }));

    if (error) setError("");
  };

  // Update regular fields.
  const handleChange = (
    e: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) setError("");
  };

  // Update the start date.
  const handleStartDateChange = (value: string) => {
    setFormData((previous) => {
      const updated = {
        ...previous,
        startsDate: value,
      };

      // Réinitialise la fin si elle devient antérieure au début.
      if (
        updated.endsDate &&
        updated.endsTime &&
        updated.startsTime &&
        isDateTimeBefore(
          updated.endsDate,
          updated.endsTime,
          updated.startsDate,
          updated.startsTime
        )
      ) {
        updated.endsDate = "";
        updated.endsTime = "";
      }

      return updated;
    });

    setError("");
  };

  // Update the start time.
  const handleStartTimeChange = (value: string) => {
    setFormData((previous) => {
      const updated = {
        ...previous,
        startsTime: value,
      };

      if (
        updated.startsDate &&
        updated.endsDate &&
        updated.endsTime &&
        isDateTimeBefore(
          updated.endsDate,
          updated.endsTime,
          updated.startsDate,
          updated.startsTime
        )
      ) {
        updated.endsDate = "";
        updated.endsTime = "";
      }

      return updated;
    });

    setError("");
  };

  // Update the end date.
  const handleEndDateChange = (value: string) => {
    setFormData((previous) => ({
      ...previous,
      endsDate: value,
      endsTime:
        value !== previous.endsDate ? "" : previous.endsTime,
    }));

    setError("");
  };

  // Sélection de l'image.
  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("The image must not exceed 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormData((previous) => ({
          ...previous,
          imageUrl: reader.result as string,
        }));

        setError("");
      }
    };

    reader.onerror = () => {
      setError("This image could not be read.");
    };

    reader.readAsDataURL(file);
  };

  // Fermer le modèle.
  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  // Validation des dates.
  const validateDates = (): boolean => {
    const {
      startsDate,
      startsTime,
      endsDate,
      endsTime,
    } = formData;

    if (!startsDate || !startsTime || !endsDate || !endsTime) {
      setError("Please choose the start and end dates and times.");
      return false;
    }

    if (startsDate < today) {
      setError("The start date cannot be in the past.");
      return false;
    }

    if (
      startsDate === today &&
      startsTime <=
        `${String(new Date().getHours()).padStart(2, "0")}:${String(
          new Date().getMinutes()
        ).padStart(2, "0")}`
    ) {
      setError("The start time must be later than the current time.");
      return false;
    }

    if (
      isDateTimeBefore(
        endsDate,
        endsTime,
        startsDate,
        startsTime
      ) ||
      (endsDate === startsDate && endsTime === startsTime)
    ) {
      setError("The end date and time must be after the start.");
      return false;
    }

    return true;
  };

  // Go to the next step.
  const goToNextStep = () => {
    setError("");

    if (step === 1) {
      if (
        !formData.title.trim() ||
        !formData.description.trim() ||
        !formData.categorie ||
        !formData.location.trim()
      ) {
        setError(
          "Complete the required information before continuing."
        );
        return;
      }
    }

    if (step === 2 && !validateDates()) {
      return;
    }

    setStep((current) => Math.min(3, current + 1));
  };

  // Go back to the previous step.
  const goToPreviousStep = () => {
    setError("");
    setStep((current) => Math.max(1, current - 1));
  };

  // Soumission du formulaire.
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (isSubmitting) return;

    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.categorie.trim() ||
      !formData.location.trim()
    ) {
      setError("Please fill in all required fields.");
      setStep(1);
      return;
    }

    if (!validateDates()) {
      setStep(2);
      return;
    }

    const capacity = Number(formData.capacity);

    if (!Number.isInteger(capacity) || capacity <= 0) {
      setError("Capacity must be an integer greater than zero.");
      return;
    }

    // Conversion des dates au format attendu par l'API.
    const startsAt = `${formData.startsDate}T${formData.startsTime}:00`;
    const endsAt = `${formData.endsDate}T${formData.endsTime}:00`;

    const eventData: Omit<Event, "id"> = {
      title: formData.title.trim(),
      description: formData.description.trim(),

      whyMeet: formData.whyMeet.trim() || null,

      objectives: formData.objectives
        .map((objective, position) => ({
          title: objective.title.trim(),
          description: objective.description.trim(),
          position,
        }))
        .filter(
          (objective) =>
            objective.title.length > 0 &&
            objective.description.length > 0
        ),

      categorie: formData.categorie,
      location: formData.location.trim(),
      imageUrl: formData.imageUrl || "/images/eventina-logo.svg",

      startsAt,
      endsAt,

      capacity,
      status: formData.status,
      privacy: formData.privacy,
    };

    try {
      await onSubmit(eventData);
    } catch (err) {
      console.error("Error while submitting the event:", err);

      const responseData = (
        err as {
          response?: {
            data?: {
              detail?: unknown;
              message?: unknown;
            } | string;
          };
        }
      )?.response?.data;

      const serverMessage =
        typeof responseData === "string"
          ? responseData
          : responseData?.detail ?? responseData?.message;

      const status = (
        err as { response?: { status?: number } }
      )?.response?.status;

      if (
        typeof serverMessage === "string" &&
        serverMessage.trim()
      ) {
        setError(serverMessage);
      } else if (status === 401) {
        setError(
          "Your session has expired. Sign in again and retry."
        );
      } else if (status === 403) {
        setError(
          "You are not allowed to save this event."
        );
      } else if (!(err as { response?: unknown })?.response) {
        setError(
          "Unable to reach the server. Make sure it is running."
        );
      } else {
        setError(
          "Saving the event failed. Check the information and try again."
        );
      }
    }
  };

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        aria-busy={isSubmitting}
      >
        {/* En-tête du modèle */}
        <div className={styles.modalHeader}>
          <div>
            <p className={styles.eyebrow}>
              Event management
            </p>

            <h2
              id="event-modal-title"
              className={styles.title}
            >
              {isEditing ? "Edit event" : "Create an event"}
            </h2>

            <p className={styles.subtitle}>
              Step {step} of 3 ·{" "}
              {step === 1
                ? "Your event"
                : step === 2
                  ? "Dates and times"
                  : "Final details"}
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Barre de progression */}
        <div
          className={styles.progressTrack}
          aria-label={`Step ${step} of 3`}
        >
          <span
            style={{
              width: `${(step / 3) * 100}%`,
            }}
          />
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.formBody}>

            {/* ÉTAPE 1 : Informations de l'événement */}
            {step === 1 && (
              <>
                <div className={styles.field}>
                  <label htmlFor="title">
                    Event title *
                  </label>

                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Tech Conference 2026"
                    maxLength={150}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="description">
                    Description *
                  </label>

                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe your event..."
                    rows={3}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="whyMeet">
                    Why organize this meetup?
                  </label>

                  <textarea
                    id="whyMeet"
                    name="whyMeet"
                    value={formData.whyMeet}
                    onChange={handleChange}
                    placeholder="Explain the purpose of this meetup..."
                    rows={3}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Objectifs */}
                <div className={styles.field}>
                  <label>
                    Event objectives (up to 3)
                  </label>

                  {formData.objectives.map(
                    (objective, index) => (
                      <div
                        className={styles.objectiveFields}
                        key={index}
                      >
                        <strong>
                          Objective {index + 1}
                        </strong>

                        <input
                          type="text"
                          value={objective.title}
                          onChange={(event) =>
                            handleObjectiveChange(
                              index,
                              "title",
                              event.target.value
                            )
                          }
                          placeholder="Objective title"
                          maxLength={150}
                          disabled={isSubmitting}
                        />

                        <textarea
                          value={objective.description}
                          onChange={(event) =>
                            handleObjectiveChange(
                              index,
                              "description",
                              event.target.value
                            )
                          }
                          placeholder="Describe this objective..."
                          rows={2}
                          disabled={isSubmitting}
                        />
                      </div>
                    )
                  )}

                  <small>
                    Objectives left completely empty will not be saved.
                  </small>
                </div>

                {/* Cover image */}
                <div className={styles.field}>
                  <label htmlFor="event-image">
                    Cover image
                  </label>

                  <label
                    htmlFor="event-image"
                    className={styles.imagePicker}
                  >
                    <span className={styles.imagePickerIcon}>
                      ↑
                    </span>

                    <span>
                      <strong>Choose a photo</strong>
                      <small>
                        PNG, JPG or WebP · 2 MB max
                      </small>
                    </span>
                  </label>

                  <input
                    className={styles.fileInput}
                    id="event-image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageChange}
                    disabled={isSubmitting}
                  />

                  {formData.imageUrl && (
                    <div className={styles.imagePreview}>
                      <img
                        src={formData.imageUrl}
                        alt="Cover preview"
                      />

                      <span>Selected image</span>
                    </div>
                  )}
                </div>

                {/* Catégorie et lieu */}
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="categorie">
                      Category *
                    </label>

                    <select
                      id="categorie"
                      name="categorie"
                      value={formData.categorie}
                      onChange={handleChange}
                      required
                      disabled={isSubmitting}
                    >
                      <option value="">
                        Choose a category
                      </option>

                      <option value="Technologie">
                        Technology
                      </option>
                      <option value="Formation">
                        Training
                      </option>
                      <option value="Business">
                        Business
                      </option>
                      <option value="Culture">
                        Culture
                      </option>
                      <option value="Sport">
                        Sport
                      </option>
                      <option value="Bien-être">
                        Wellness
                      </option>
                      <option value="Entrepreneuriat">
                        Entrepreneurship
                      </option>
                      <option value="Arts">
                        Arts
                      </option>
                      <option value="Design">
                        Design
                      </option>
                      <option value="Autre">
                        Other
                      </option>
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="location">
                      Location *
                    </label>

                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      placeholder="e.g. Tunis"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </>
            )}

            {/* ÉTAPE 2 : Dates et horaires */}
            {step === 2 && (
              <>
                <div className={styles.dateIntro}>
                  <span
                    className={styles.calendarIcon}
                    aria-hidden="true"
                  >
                    ◷
                  </span>

                  <div>
                    <strong>
                      When will your event take place?
                    </strong>

                    <span>
                      Select the start and end date and time.
                    </span>
                  </div>
                </div>

                <div className={styles.formGrid}>
                  {/* Début */}
                  <div className={styles.field}>
                    <label htmlFor="startsDate">
                      Start date *
                    </label>

                    <input
                      type="date"
                      id="startsDate"
                      name="startsDate"
                      value={formData.startsDate}
                      min={today}
                      onChange={(e) =>
                        handleStartDateChange(e.target.value)
                      }
                      required
                      disabled={isSubmitting}
                    />

                    <label htmlFor="startsTime">
                      Start time *
                    </label>

                    <input
                      type="time"
                      id="startsTime"
                      name="startsTime"
                      value={formData.startsTime}
                      onChange={(e) =>
                        handleStartTimeChange(e.target.value)
                      }
                      required
                      disabled={isSubmitting}
                    />
                  </div>

                  {/* Fin */}
                  <div className={styles.field}>
                    <label htmlFor="endsDate">
                      End date *
                    </label>

                    <input
                      type="date"
                      id="endsDate"
                      name="endsDate"
                      value={formData.endsDate}
                      min={formData.startsDate || today}
                      onChange={(e) =>
                        handleEndDateChange(e.target.value)
                      }
                      required
                      disabled={isSubmitting}
                    />

                    <label htmlFor="endsTime">
                      End time *
                    </label>

                    <input
                      type="time"
                      id="endsTime"
                      name="endsTime"
                      value={formData.endsTime}
                      min={
                        formData.endsDate === formData.startsDate
                          ? formData.startsTime || undefined
                          : undefined
                      }
                      onChange={handleChange}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                {/* Résumé dynamique */}
                {(formData.startsDate ||
                  formData.endsDate) && (
                  <div className={styles.dateSummary}>
                    <strong>
                      Schedule summary
                    </strong>

                    <p>
                      Start:{" "}
                      {formData.startsDate || "Date not selected"}
                      {" at "}
                      {formData.startsTime || "--:--"}
                    </p>

                    <p>
                      End:{" "}
                      {formData.endsDate || "Date not selected"}
                      {" at "}
                      {formData.endsTime || "--:--"}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* ÉTAPE 3 : Capacité et statut */}
            {step === 3 && (
              <>
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="capacity">
                      Capacity *
                    </label>

                    <input
                      type="number"
                      id="capacity"
                      name="capacity"
                      value={formData.capacity}
                      onChange={handleChange}
                      min="1"
                      step="1"
                      required
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="status">
                      Status
                    </label>

                    <select
                      id="status"
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      disabled={isSubmitting}
                    >
                      <option value="DRAFT">
                        Draft
                      </option>

                      <option value="PUBLISHED">
                        Published
                      </option>
                    </select>
                  </div>
                </div>

                {/* Privacy */}
                <div className={styles.field}>
                  <label htmlFor="privacy">
                    Privacy
                  </label>

                  <select
                    id="privacy"
                    name="privacy"
                    value={formData.privacy}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  >
                    <option value="PUBLIC">
                      Public
                    </option>

                    <option value="PRIVATE">
                      Private
                    </option>
                  </select>
                </div>
              </>
            )}

            {/* Message d'erreur */}
            {error && (
              <p
                className={styles.error}
                role="alert"
              >
                {error}
              </p>
            )}
          </div>

          {/* Pied du modèle */}
          <div className={styles.modalFooter}>
            {step > 1 && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={goToPreviousStep}
                disabled={isSubmitting}
              >
                Back
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            )}

            {step < 3 ? (
              <button
                key="continue"
                type="button"
                className={styles.submitButton}
                onClick={goToNextStep}
                disabled={isSubmitting}
              >
                Continue{" "}
                <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button
                key="create"
                type="submit"
                className={styles.submitButton}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Saving..."
                  : isEditing
                    ? "Save changes"
                    : "Create event"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
