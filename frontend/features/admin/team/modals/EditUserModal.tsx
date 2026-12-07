"use client";

import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import type {
  User,
  UserRole,
  UpdateUserRequest,
} from "@/services/user.service";
import styles from "./EditUserModal.module.css";

function requestErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError<{ detail?: unknown; message?: unknown }>(error)) {
    const responseMessage =
      error.response?.data?.detail ?? error.response?.data?.message;

    if (typeof responseMessage === "string" && responseMessage.trim()) {
      return responseMessage;
    }
  }

  return error instanceof Error ? error.message : fallback;
}

interface EditUserModalProps {
  member: User;
  canChangeRole: boolean;
  onClose: () => void;
  onSave: (data: UpdateUserRequest) => Promise<void>;
  onToggleActive: (active: boolean) => Promise<void>;
}

export default function EditUserModal({
  member,
  canChangeRole,
  onClose,
  onSave,
  onToggleActive,
}: EditUserModalProps) {
  const [firstName, setFirstName] = useState(member.firstName);
  const [lastName, setLastName] = useState(member.lastName);
  const [email, setEmail] = useState(member.email);
  const [role, setRole] = useState<UserRole>(member.role);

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
    setRole(member.role);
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
        ...(canChangeRole ? { role } : {}),
      });
    } catch (err) {
      setError(requestErrorMessage(err, "Unable to update member."));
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
        requestErrorMessage(err, "Unable to update member status.")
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

            {canChangeRole && (
              <div className={styles.field}>
                <label htmlFor="role">Role</label>
                <select
                  id="role"
                  value={role}
                  onChange={(event) =>
                    setRole(event.target.value as UserRole)
                  }
                  disabled={saving || changingStatus}
                >
                  <option value="ADMIN">Admin</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ORGANIZER">Organizer</option>
                </select>

                {role !== member.role && (
                  <p className={styles.fieldHint}>
                    Changing the role releases the events currently assigned
                    to this member.
                  </p>
                )}
              </div>
            )}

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
