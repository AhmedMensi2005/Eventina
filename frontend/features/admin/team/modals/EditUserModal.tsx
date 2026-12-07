"use client";

import { useState, type FormEvent } from "react";
import type {
  User,
  UpdateUserRequest,
} from "@/services/user.service";
import styles from "./EditUserModal.module.css";

interface EditUserModalProps {
  member: User;
  onClose: () => void;
  onSave: (data: UpdateUserRequest) => Promise<void>;
  onToggleActive: (active: boolean) => Promise<void>;
}

export default function EditUserModal({
  member,
  onClose,
  onSave,
  onToggleActive,
}: EditUserModalProps) {
  const [firstName, setFirstName] = useState(member.firstName);
  const [lastName, setLastName] = useState(member.lastName);
  const [email, setEmail] = useState(member.email);

  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [error, setError] = useState("");

  const [previousMember, setPreviousMember] = useState(member);
  // Reset only when the parent supplies a different member, not after an effect.
  if (member !== previousMember) {
    setPreviousMember(member);
    setFirstName(member.firstName);
    setLastName(member.lastName);
    setEmail(member.email);
    setError("");
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setSaving(true);

      await onSave({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update member."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    setError("");

    try {
      setChangingStatus(true);
      await onToggleActive(!member.active);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update member status."
      );
    } finally {
      setChangingStatus(false);
    }
  };

  return (
    <div className={styles.overlay} onMouseDown={onClose}>
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-user-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id="edit-user-title">Edit team member</h2>
            <p>Update this member&apos;s information.</p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={saving || changingStatus}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.body}>
            <div className={styles.field}>
              <label htmlFor="firstName">First name</label>
              <input
                id="firstName"
                type="text"
                maxLength={100}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="lastName">Last name</label>
              <input
                id="lastName"
                type="text"
                maxLength={100}
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                maxLength={255}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className={styles.statusSection}>
              <div className={styles.statusInfo}>
                <strong>Account status</strong>
                <span>
                  {member.active
                    ? "This account is currently active."
                    : "This account is currently inactive."}
                </span>
              </div>

              <button
                type="button"
                className={`${styles.statusButton} ${
                  member.active
                    ? styles.deactivateButton
                    : styles.activateButton
                }`}
                onClick={handleToggleActive}
                disabled={saving || changingStatus}
              >
                {changingStatus
                  ? "Updating..."
                  : member.active
                    ? "Deactivate"
                    : "Activate"}
              </button>
            </div>

            {error && <p className={styles.error}>{error}</p>}
          </div>

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onClose}
              disabled={saving || changingStatus}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={styles.saveButton}
              disabled={saving || changingStatus}
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
