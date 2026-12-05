
"use client";

import { useState } from "react";
import Image from "next/image";
import type { ChangeEvent, FormEvent } from "react";

import type { Event, EventStatus } from "@/types/event";

import styles from "./EventModel.module.css";

type EventModelProps = {
  onClose: () => void;
  onSubmit: (eventData: Omit<Event, "id">) => void | Promise<void>;
  isSubmitting?: boolean;
};

export default function EventModel({
  onClose,
  onSubmit,
  isSubmitting = false,
}: EventModelProps) {
  const [step, setStep] = useState(1);
  // Form data
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    objectives: "",
    categorie: "",
    location: "",
    imageUrl: "/images/event-cover.jpg",
    startsAt: "",
    endsAt: "",
    capacity: "30",
    status: "DRAFT" as EventStatus,
    privacy: "PUBLIC" as Event["privacy"],
  });

  const [error, setError] = useState("");

  // Handle input changes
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

    if (error) {
      setError("");
    }
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Veuillez sélectionner une image valide.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 2 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormData((previous) => ({ ...previous, imageUrl: reader.result as string }));
        setError("");
      }
    };
    reader.readAsDataURL(file);
  };

  // Close modal
  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const goToNextStep = () => {
    setError("");
    if (step === 1 && (!formData.title.trim() || !formData.description.trim() || !formData.categorie || !formData.location.trim())) {
      setError("Complétez les informations obligatoires avant de continuer.");
      return;
    }
    if (step === 2) {
      const start = new Date(formData.startsAt);
      const end = new Date(formData.endsAt);
      if (!formData.startsAt || !formData.endsAt || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        setError("Choisissez une date de fin après la date de début.");
        return;
      }
    }
    setStep((current) => Math.min(3, current + 1));
  };

  // Validate and submit form
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (isSubmitting) return;

    // Required fields validation
    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.categorie.trim() ||
      !formData.location.trim()
    ) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    // Date validation
    const startDate = new Date(formData.startsAt);
    const endDate = new Date(formData.endsAt);

    if (
      !formData.startsAt ||
      !formData.endsAt ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      setError("Veuillez saisir des dates valides.");
      return;
    }

    if (endDate <= startDate) {
      setError("La date de fin doit être après la date de début.");
      return;
    }

    // Capacity validation
    const capacity = Number(formData.capacity);

    if (!Number.isInteger(capacity) || capacity <= 0) {
      setError("La capacité doit être un entier supérieur à zéro.");
      return;
    }

    // Prepare data compatible with the Java Event entity
    const eventData: Omit<Event, "id"> = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      objectives: formData.objectives.trim() || null,
      categorie: formData.categorie,
      location: formData.location.trim(),
      imageUrl: formData.imageUrl || "/images/event-cover.jpg",
      startsAt: formData.startsAt,
      endsAt: formData.endsAt,
      capacity,
      status: formData.status,
      privacy: formData.privacy,
    };

    try {
      await onSubmit(eventData);
    } catch (err) {
      console.error("Error while submitting the event:", err);
      const responseData = (err as {
        response?: { data?: { detail?: unknown; message?: unknown } | string };
      })?.response?.data;
      const serverMessage = typeof responseData === "string"
        ? responseData
        : responseData?.detail ?? responseData?.message;
      const status = (err as { response?: { status?: number } })?.response?.status;

      if (typeof serverMessage === "string" && serverMessage.trim()) {
        setError(serverMessage);
      } else if (status === 401) {
        setError("Votre session a expiré. Reconnectez-vous puis réessayez.");
      } else if (status === 403) {
        setError("Vous n'avez pas l'autorisation de créer un événement.");
      } else if (!(err as { response?: unknown })?.response) {
        setError("Impossible de joindre le serveur. Vérifiez qu'il est démarré.");
      } else {
        setError("La création a échoué. Vérifiez les informations puis réessayez.");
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
        {/* Modal header */}
        <div className={styles.modalHeader}>
          <div>
            <p className={styles.eyebrow}>
              Espace événementiel
            </p>

            <h2 id="event-modal-title" className={styles.title}>
              Créer un événement
            </h2>

            <p className={styles.subtitle}>Étape {step} sur 3 · {step === 1 ? "Votre événement" : step === 2 ? "Date et horaires" : "Derniers détails"}</p>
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

        <div className={styles.progressTrack} aria-label={`Étape ${step} sur 3`}>
          <span style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        {/* Event form */}
        <form onSubmit={handleSubmit}>
          <div className={styles.formBody}>
            {step === 1 && <>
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

            {/* Description */}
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

            {/* Objectives */}
            <div className={styles.field}>
              <label htmlFor="objectives">
                Objectifs
              </label>

              <textarea
                id="objectives"
                name="objectives"
                value={formData.objectives}
                onChange={handleChange}
                placeholder="Quels sont les objectifs ?"
                rows={2}
                disabled={isSubmitting}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="event-image">Image de couverture</label>
              <label htmlFor="event-image" className={styles.imagePicker}>
                <span className={styles.imagePickerIcon}>↑</span>
                <span>
                  <strong>Choisir une photo</strong>
                  <small>PNG, JPG ou WebP · 2 Mo maximum</small>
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
                  <Image src={formData.imageUrl} alt="Aperçu de la couverture" fill sizes="(max-width: 640px) 90vw, 540px" unoptimized />
                  <span>Image sélectionnée</span>
                </div>
              )}
            </div>

            {/* Category and location */}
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

                  <option value="Technologie">Technologie</option>
                  <option value="Formation">Formation</option>
                  <option value="Business">Business</option>
                  <option value="Culture">Culture</option>
                  <option value="Sport">Sport</option>
                  <option value="Autre">Autre</option>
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

            </>}

            {/* Start and end dates */}
            {step === 2 && <>
            <div className={styles.dateIntro}>
              <span className={styles.calendarIcon} aria-hidden="true">◷</span>
              <div><strong>Quand aura lieu votre événement ?</strong><span>Les horaires sont modifiables à tout moment.</span></div>
            </div>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="startsAt">
                  Date de début *
                </label>

                <input
                  type="datetime-local"
                  id="startsAt"
                  name="startsAt"
                  value={formData.startsAt}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="endsAt">
                  Date de fin *
                </label>

                <input
                  type="datetime-local"
                  id="endsAt"
                  name="endsAt"
                  value={formData.endsAt}
                  onChange={handleChange}
                  min={formData.startsAt || undefined}
                  required
                  disabled={isSubmitting}
                />
              </div>
            </div>
            </>}

            {/* Capacity and status */}
            {step === 3 && <>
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
                  <option value="DRAFT">Brouillon</option>
                  <option value="PUBLISHED">Publié</option>
                </select>
              </div>
            </div>
            </>}

            {/* Privacy */}
            {step === 3 && <div className={styles.field}>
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
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Privé</option>
              </select>
            </div>}

            {/* Validation error */}
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Modal footer */}
          <div className={styles.modalFooter}>
            {step > 1 && <button
              type="button"
              className={styles.cancelButton}
              onClick={() => { setError(""); setStep((current) => current - 1); }}
              disabled={isSubmitting}
            >
              Retour
            </button>}

            {step === 1 && <button type="button" className={styles.cancelButton} onClick={handleClose} disabled={isSubmitting}>Annuler</button>}

            {step < 3 ? <button key="continue" type="button" className={styles.submitButton} onClick={goToNextStep} disabled={isSubmitting}>Continuer <span aria-hidden="true">→</span></button> : <button
              key="create"
              type="submit"
              className={styles.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Enregistrement..."
                : "Créer l'événement"}
            </button>}
          </div>
        </form>
      </div>
    </div>
  );
}
