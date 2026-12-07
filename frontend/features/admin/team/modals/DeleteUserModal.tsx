"use client";

import { useState } from "react";
import type { User } from "@/services/user.service";
import styles from "./DeleteUserModal.module.css";

interface DeleteUserModalProps {
  member: User;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function DeleteUserModal({
  member,
  onClose,
  onConfirm,
}: DeleteUserModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    try {
      setLoading(true);
      setError("");

      await onConfirm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete this team member."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onMouseDown={onClose}>
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.icon}>!</div>

        <h2 id="delete-user-title">Delete team member?</h2>

        <p className={styles.description}>
          Are you sure you want to permanently delete{" "}
          <strong>
            {member.firstName} {member.lastName}
          </strong>
          ?
        </p>

        <p className={styles.details}>
          This action cannot be undone. The member will be removed from your
          team.
        </p>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="button"
            className={styles.deleteButton}
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? "Deleting..." : "Delete member"}
          </button>
        </div>
      </section>
    </div>
  );
}