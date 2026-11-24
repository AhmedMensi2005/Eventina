
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import AuthField from "../components/AuthField";
import GoogleButton from "../components/GoogleButton";
import { login } from "@/services/auth.service ";

import styles from "./Login.module.css";

export default function Login() {
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    // Basic validation
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      const response = await login({
        email,
        password,
      });

      // JWT is already stored by auth.service.ts.
      // You can access the authenticated user here.
      const user = response.user;

      console.log("Authenticated user:", user);

      // Redirect after successful login
      router.push("/admin/events");

    } catch (err: any) {
      const status = err.response?.status;
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message;

      if (status === 401) {
        setError("Invalid email or password.");
      } else if (status === 403) {
        setError("Your account does not have permission to sign in.");
      } else if (!err.response) {
        setError("Unable to connect to the server. Please try again.");
      } else {
        setError(message || "Login failed. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <header className={styles.header}>
        <h1>Welcome back</h1>

        <p className={styles.subtitle}>
          Sign in to start discovering available events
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
          label="Email"
          name="email"
          type="email"
          placeholder="example@gmail.com"
          autoComplete="email"
          required
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          placeholder="Your password"
          autoComplete="current-password"
          required
        />

        <Link href="/forgot-password" className={styles.forgot}>
          Forgot password?
        </Link>

        <button
          type="submit"
          className={styles.submit}
          disabled={loading}
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <hr className={styles.divider} />

      <GoogleButton label="Sign in with Google" />

      <p className={styles.footer}>
        Don&apos;t have an account?{" "}
        <Link href="/register">Sign up</Link>
      </p>
    </>
  );
}
