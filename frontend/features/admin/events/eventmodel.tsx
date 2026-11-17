
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import type { Event, EventStatus } from "@/types/event";

import styles from "./EventModel.module.css";

type EventModelProps = {
  onClose: () => void;
  onSubmit: (eventData: Omit<Event, "id">) => void;
};

export default function EventModel({
  onClose,
  onSubmit,
}: EventModelProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    objectives: "",
    categorie: "",
    location: "",
    startsAt: "",
    endsAt: "",
    capacity: "30",
    status: "DRAFT" as EventStatus,
    privacy: "PUBLIC" as Event["privacy"],
  });

  const [error, setError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (
      new Date(formData.endsAt) <=
      new Date(formData.startsAt)
    ) {
      setError("La date de fin doit être après la date de début.");
      return;
    }

    if (Number(formData.capacity) <= 0) {
      setError("La capacité doit être supérieure à zéro.");
      return;
    }

    onSubmit({
      ...formData,
      capacity: Number(formData.capacity),
    });
  };

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
      >
        <div className={styles.modalHeader}>
          <div>
            <p className={styles.eyebrow}>
              Espace événementiel
            </p>

            <h2 id="event-modal-title" className={styles.title}>
              Créer un événement
            </h2>

            <p className={styles.subtitle}>
              Remplissez les informations de votre événement.
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Fermer"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.formBody}>

            <div className={styles.field}>
              <label htmlFor="title">Titre de l'événement *</label>
              <input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Ex : Conférence Tech 2026"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Décrivez votre événement..."
                rows={3}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="objectives">Objectifs</label>
              <textarea
                id="objectives"
                name="objectives"
                value={formData.objectives}
                onChange={handleChange}
                placeholder="Quels sont les objectifs ?"
                rows={2}
              />
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="categorie">Catégorie *</label>
                <select
                  id="categorie"
                  name="categorie"
                  value={formData.categorie}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choisir une catégorie</option>
                  <option value="Technologie">Technologie</option>
                  <option value="Formation">Formation</option>
                  <option value="Business">Business</option>
                  <option value="Culture">Culture</option>
                  <option value="Sport">Sport</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="location">Lieu *</label>
                <input
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Ex : Tunis"
                  required
                />
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="startsAt">Date de début *</label>
                <input
                  type="datetime-local"
                  id="startsAt"
                  name="startsAt"
                  value={formData.startsAt}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="endsAt">Date de fin *</label>
                <input
                  type="datetime-local"
                  id="endsAt"
                  name="endsAt"
                  value={formData.endsAt}
                  onChange={handleChange}
                  min={formData.startsAt || undefined}
                  required
                />
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="capacity">Capacité *</label>
                <input
                  type="number"
                  id="capacity"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleChange}
                  min="1"
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="status">Statut</label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="DRAFT">Brouillon</option>
                  <option value="PUBLISHED">Publié</option>
                </select>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="privacy">Confidentialité</label>
              <select
                id="privacy"
                name="privacy"
                value={formData.privacy}
                onChange={handleChange}
              >
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Privé</option>
              </select>
            </div>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onClose}
            >
              Annuler
            </button>

            <button
              type="submit"
              className={styles.submitButton}
            >
              Créer l'événement
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
