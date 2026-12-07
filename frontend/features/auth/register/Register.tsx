
"use client";

import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";

import AuthField from "../components/AuthField";
import GoogleButton from "../components/GoogleButton";
import { register } from "@/services/auth.service ";

import styles from "./Register.module.css";

export default function Register() {
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string>
  >({});

  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);

    const firstName = String(formData.get("firstName") || "").trim();
    const lastName = String(formData.get("lastName") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(
      formData.get("confirmPassword") || ""
    );

    // Frontend validation
    const errors: Record<string, string> = {};

    if (!firstName) {
      errors.firstName = "First name is required";
    }

    if (!lastName) {
      errors.lastName = "Last name is required";
    }

    if (!email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Invalid email address";
    }

    if (password.length < 8 || password.length > 72) {
      errors.password = "Password must contain between 8 and 72 characters";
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
      setLoading(true);

      await register({
        firstName,
        lastName,
        email,
        password,
      });

      // Registration successful.
      // Backend does not return a JWT here.
      router.push("/login");

    } catch (err: unknown) {
      const response = isAxiosError<{ detail?: string; message?: string }>(err)
        ? err.response
        : undefined;
      const status = response?.status;
      const message =
        response?.data?.detail ||
        response?.data?.message;

      if (status === 409) {
        setError("This email is already registered.");
      } else if (status === 400) {
        setError(message || "Please check your registration information.");
      } else if (!response) {
        setError("Unable to connect to the server. Please try again.");
      } else {
        setError(message || "Registration failed. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <header className={styles.header}>
        <h1>Create account</h1>
        <p className={styles.subtitle}>
          Join Eventina to discover and book events
        </p>
      </header>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        noValidate
      >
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
          label="Email"
          name="email"
          type="email"
          placeholder="example@gmail.com"
          autoComplete="email"
          error={fieldErrors.email}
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
          disabled={loading}
        >
          {loading ? "Creating account…" : "Sign up"}
        </button>
      </form>

      <hr className={styles.divider} />

      <GoogleButton label="Sign up with Google" />

      <p className={styles.footer}>
        Already have an account?{" "}
        <Link href="/login">Sign in</Link>
      </p>
    </>
  );
}
