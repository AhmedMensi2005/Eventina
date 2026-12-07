"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import AuthField from "../components/AuthField";
import {
  acceptInvitation,
  invitationErrorMessage,
  validateInvitation,
  type InvitationDetails,
} from "@/services/invitation.service";

import styles from "./InvitationAccept.module.css";

type Stage = "loading" | "ready" | "accepted" | "invalid";

interface InvitationAcceptProps {
  token: string;
}

export default function InvitationAccept({
  token,
}: InvitationAcceptProps) {
  const [stage, setStage] = useState<Stage>("loading");
  const [details, setDetails] = useState<InvitationDetails | null>(
    null
  );
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string>
  >({});
  const [submitting, setSubmitting] = useState(false);

  // Load the invitation when the page opens.
  useEffect(() => {
    let cancelled = false;

    validateInvitation(token)
      .then((invitation) => {
        if (!cancelled) {
          setDetails(invitation);
          setStage("ready");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            invitationErrorMessage(
              err,
              "This invitation is invalid, expired, or already used."
            )
          );
          setStage("invalid");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const firstName = String(formData.get("firstName") || "").trim();
    const lastName = String(formData.get("lastName") || "").trim();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(
      formData.get("confirmPassword") || ""
    );

    const errors: Record<string, string> = {};

    if (!firstName) {
      errors.firstName = "First name is required";
    }

    if (!lastName) {
      errors.lastName = "Last name is required";
    }

    if (password.length < 8 || password.length > 72) {
      errors.password =
        "Password must contain between 8 and 72 characters";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setSubmitting(true);

      await acceptInvitation({
        token,
        firstName,
        lastName,
        password,
      });

      setStage("accepted");
    } catch (err: unknown) {
      setError(
        invitationErrorMessage(
          err,
          "Your account could not be created. Please try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (stage === "loading") {
    return <p>Loading your invitation…</p>;
  }

  if (stage === "invalid") {
    return (
      <>
        <header className={styles.header}>
          <h1>Invitation unavailable</h1>
          <p className={styles.subtitle}>{error}</p>
        </header>

        <p className={styles.footer}>
          <Link href="/login">Go to sign in</Link>
        </p>
      </>
    );
  }

  if (stage === "accepted") {
    return (
      <>
        <div className={styles.successIcon}>✓</div>

        <header className={styles.header}>
          <h1>Account created</h1>
          <p className={styles.subtitle}>
            Your account is active. You can now sign in with your
            email and password.
          </p>
        </header>

        <p className={styles.footer}>
          <Link href="/login">Sign in to Eventina</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <header className={styles.header}>
        <h1>Join {details?.companyName}</h1>
        <p className={styles.subtitle}>
          {details?.invitedByName} invited you to join as{" "}
          {details?.role === "MANAGER" ? "a manager" : "an organizer"}.
        </p>
      </header>

      <div className={styles.details}>
        <p>
          <span>Invitation for</span>
          <strong>{details?.email}</strong>
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <AuthField
          label="First name"
          name="firstName"
          placeholder="Your first name"
          autoComplete="given-name"
          error={fieldErrors.firstName}
          required
        />

        <AuthField
          label="Last name"
          name="lastName"
          placeholder="Your last name"
          autoComplete="family-name"
          error={fieldErrors.lastName}
          required
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          error={fieldErrors.password}
          required
        />

        <AuthField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          placeholder="Repeat your password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          required
        />

        <button
          type="submit"
          className={styles.submit}
          disabled={submitting}
        >
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </>
  );
}
