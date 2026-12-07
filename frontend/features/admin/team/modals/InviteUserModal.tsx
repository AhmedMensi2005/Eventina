"use client";

import { useState, type FormEvent } from "react";

import type { UserRole } from "@/services/user.service";

import styles from "./InviteUserModal.module.css";

export type InvitableRole = "MANAGER" | "ORGANIZER";

export type InviteUserData = {
  email: string;
  role: InvitableRole;
};

interface InviteUserModalProps {
  currentUserRole: UserRole;
  onClose: () => void;
  onInvite: (data: InviteUserData) => Promise<void>;
}

export default function InviteUserModal({
  currentUserRole,
  onClose,
  onInvite,
}: InviteUserModalProps) {
  const availableRoles: InvitableRole[] =
    currentUserRole === "ADMIN"
      ? ["MANAGER", "ORGANIZER"]
      : currentUserRole === "MANAGER"
        ? ["ORGANIZER"]
        : [];

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InvitableRole>(
    availableRoles[0] ?? "ORGANIZER"
  );
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Please enter an email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!availableRoles.includes(role)) {
      setError("You are not allowed to invite this role.");
      return;
    }

    try {
      setSubmitting(true);

      await onInvite({
        email: trimmedEmail,
        role,
      });

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create the invitation. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (availableRoles.length === 0) {
    return null;
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <section
        className={styles.modal}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-title"
      >
        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          disabled={submitting}
          aria-label="Close invitation modal"
        >
          ×
        </button>

        {success ? (
          <div className={styles.success}>
            <div className={styles.successIcon}>✓</div>

            <span className={styles.eyebrow}>TEAM MANAGEMENT</span>

            <h2>Invitation sent!</h2>

            <p>
              The invitation for <strong>{email}</strong> has
              been created.
            </p>

            <p className={styles.demoNote}>
              The invited person will receive an email with a
              secure link to create their account.
            </p>

            <button
              type="button"
              className={styles.submitButton}
              onClick={onClose}
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className={styles.heading}>
              <span className={styles.eyebrow}>
                TEAM MANAGEMENT
              </span>

              <h2 id="invite-title">Invite a team member</h2>

              <p>
                Enter the email address of the person you want
                to add to your team.
              </p>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="invite-email">
                  Email address
                </label>

                <input
                  id="invite-email"
                  type="email"
                  placeholder="name@gmail.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoFocus
                  disabled={submitting}
                />
              </div>

              <div className={styles.field}>
                <label>Choose a role</label>

                <div className={styles.roleOptions}>
                  {availableRoles.map((availableRole) => (
                    <button
                      key={availableRole}
                      type="button"
                      className={`${styles.roleButton} ${
                        role === availableRole ? styles.roleSelected : ""
                      }`}
                      onClick={() => setRole(availableRole)}
                      aria-pressed={role === availableRole}
                      disabled={submitting}
                    >
                      <span className={styles.roleIndicator}>
                        {role === availableRole && (
                          <span className={styles.roleIndicatorDot} />
                        )}
                      </span>

                      <span className={styles.roleText}>
                        <strong>
                          {availableRole === "MANAGER"
                            ? "Manager"
                            : "Organizer"}
                        </strong>

                        <small>
                          {availableRole === "MANAGER"
                            ? "Manage your team"
                            : "Organize events"}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>

                {currentUserRole === "MANAGER" && (
                  <span className={styles.hint}>
                    Managers can invite organizers only.
                  </span>
                )}
              </div>

              {error && (
                <p className={styles.error}>{error}</p>
              )}

              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={onClose}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={submitting}
                >
                  {submitting ? "Sending…" : "Send invitation"}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
