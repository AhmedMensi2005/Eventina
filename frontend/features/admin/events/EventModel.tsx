
"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import type { Event, EventStatus } from "@/types/event";

import styles from "./EventModel.module.css";

type EventModelProps = {
  onClose: () => void;
  onSubmit: (eventData: Omit<Event, "id">) => void | Promise<void>;
  isSubmitting?: boolean;
};

// Retourne la date locale au format YYYY-MM-DD.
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

export default function EventModel({
  onClose,
  onSubmit,
  isSubmitting = false,
}: EventModelProps) {
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    whyMeet: "",

    objectives: [
      { title: "", description: "" },
      { title: "", description: "" },
      { title: "", description: "" },
    ],

    categorie: "",
    location: "",
    imageUrl: "/images/event-cover.jpg",

    // Dates et heures séparées pour une sélection plus simple.
    startsDate: "",
    startsTime: "",
    endsDate: "",
    endsTime: "",

    capacity: "30",
    status: "DRAFT" as EventStatus,
    privacy: "PUBLIC" as Event["privacy"],
  });

  const today = getLocalDateString();

  // Mise à jour des objectifs.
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

  // Mise à jour des champs classiques.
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

  // Mise à jour de la date de début.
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

  // Mise à jour de l'heure de début.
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

  // Mise à jour de la date de fin.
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
      setError("Veuillez sélectionner une image valide.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 2 Mo.");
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
      setError("Impossible de lire cette image.");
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
      setError("Veuillez choisir les dates et les horaires de début et de fin.");
      return false;
    }

    if (startsDate < today) {
      setError("La date de début ne peut pas être dans le passé.");
      return false;
    }

    if (
      startsDate === today &&
      startsTime <=
        `${String(new Date().getHours()).padStart(2, "0")}:${String(
          new Date().getMinutes()
        ).padStart(2, "0")}`
    ) {
      setError("L'heure de début doit être ultérieure à l'heure actuelle.");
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
      setError("La date et l'heure de fin doivent être après le début.");
      return false;
    }

    return true;
  };

  // Passer à l'étape suivante.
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
          "Complétez les informations obligatoires avant de continuer."
        );
        return;
      }
    }

    if (step === 2 && !validateDates()) {
      return;
    }

    setStep((current) => Math.min(3, current + 1));
  };

  // Retour à l'étape précédente.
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
      setError("Veuillez remplir tous les champs obligatoires.");
      setStep(1);
      return;
    }

    if (!validateDates()) {
      setStep(2);
      return;
    }

    const capacity = Number(formData.capacity);

    if (!Number.isInteger(capacity) || capacity <= 0) {
      setError("La capacité doit être un entier supérieur à zéro.");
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
      imageUrl: formData.imageUrl || "/images/event-cover.jpg",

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
          "Votre session a expiré. Reconnectez-vous puis réessayez."
        );
      } else if (status === 403) {
        setError(
          "Vous n'avez pas l'autorisation de créer un événement."
        );
      } else if (!(err as { response?: unknown })?.response) {
        setError(
          "Impossible de joindre le serveur. Vérifiez qu'il est démarré."
        );
      } else {
        setError(
          "La création a échoué. Vérifiez les informations puis réessayez."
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
              Espace événementiel
            </p>

            <h2
              id="event-modal-title"
              className={styles.title}
            >
              Créer un événement
            </h2>

            <p className={styles.subtitle}>
              Étape {step} sur 3 ·{" "}
              {step === 1
                ? "Votre événement"
                : step === 2
                  ? "Date et horaires"
                  : "Derniers détails"}
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Fermer"
          >
            ×
          </button>
        </div>

        {/* Barre de progression */}
        <div
          className={styles.progressTrack}
          aria-label={`Étape ${step} sur 3`}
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
                    Titre de l&apos;événement *
                  </label>

                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Ex : Conférence Tech 2026"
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
                    placeholder="Décrivez votre événement..."
                    rows={3}
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="whyMeet">
                    Pourquoi organiser cette rencontre ?
                  </label>

                  <textarea
                    id="whyMeet"
                    name="whyMeet"
                    value={formData.whyMeet}
                    onChange={handleChange}
                    placeholder="Expliquez le sens et la raison de cette rencontre..."
                    rows={3}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Objectifs */}
                <div className={styles.field}>
                  <label>
                    Objectifs de l&apos;événement (jusqu&apos;à 3)
                  </label>

                  {formData.objectives.map(
                    (objective, index) => (
                      <div
                        className={styles.objectiveFields}
                        key={index}
                      >
                        <strong>
                          Objectif {index + 1}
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
                          placeholder="Titre de l'objectif"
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
                          placeholder="Décrivez cet objectif..."
                          rows={2}
                          disabled={isSubmitting}
                        />
                      </div>
                    )
                  )}

                  <small>
                    Les objectifs laissés entièrement vides ne seront pas enregistrés.
                  </small>
                </div>

                {/* Image de couverture */}
                <div className={styles.field}>
                  <label htmlFor="event-image">
                    Image de couverture
                  </label>

                  <label
                    htmlFor="event-image"
                    className={styles.imagePicker}
                  >
                    <span className={styles.imagePickerIcon}>
                      ↑
                    </span>

                    <span>
                      <strong>Choisir une photo</strong>
                      <small>
                        PNG, JPG ou WebP · 2 Mo maximum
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
                        alt="Aperçu de la couverture"
                      />

                      <span>Image sélectionnée</span>
                    </div>
                  )}
                </div>

                {/* Catégorie et lieu */}
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="categorie">
                      Catégorie *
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
                        Choisir une catégorie
                      </option>

                      <option value="Technologie">
                        Technologie
                      </option>
                      <option value="Formation">
                        Formation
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
                      <option value="Autre">
                        Autre
                      </option>
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="location">
                      Lieu *
                    </label>

                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      placeholder="Ex : Tunis"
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
                      Quand aura lieu votre événement ?
                    </strong>

                    <span>
                      Sélectionnez la date et l&apos;heure de début et de fin.
                    </span>
                  </div>
                </div>

                <div className={styles.formGrid}>
                  {/* Début */}
                  <div className={styles.field}>
                    <label htmlFor="startsDate">
                      Date de début *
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
                      Heure de début *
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
                      Date de fin *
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
                      Heure de fin *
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
                      Récapitulatif des horaires
                    </strong>

                    <p>
                      Début :{" "}
                      {formData.startsDate || "Date non choisie"}
                      {" à "}
                      {formData.startsTime || "--:--"}
                    </p>

                    <p>
                      Fin :{" "}
                      {formData.endsDate || "Date non choisie"}
                      {" à "}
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
                      Capacité *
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
                      Statut
                    </label>

                    <select
                      id="status"
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      disabled={isSubmitting}
                    >
                      <option value="DRAFT">
                        Brouillon
                      </option>

                      <option value="PUBLISHED">
                        Publié
                      </option>
                    </select>
                  </div>
                </div>

                {/* Confidentialité */}
                <div className={styles.field}>
                  <label htmlFor="privacy">
                    Confidentialité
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
                      Privé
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
                Retour
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Annuler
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
                Continuer{" "}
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
                  ? "Enregistrement..."
                  : "Créer l'événement"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
