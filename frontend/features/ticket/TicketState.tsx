import { RetryTicketButton } from "./TicketActions";
import Link from "next/link";
import styles from "./Ticket.module.css";

const messages = {
  unauthenticated: {
    title: "Sign in to view your ticket",
    description: "Use the Eventina account you registered with. Your ticket will open after you sign in.",
  },
  invalid: {
    title: "Ticket not found",
    description:
      "This link may be invalid, your registration may not be approved, or you may be signed in to a different account. Sign in using the account that received the acceptance email, or contact the event organizer.",
  },
  revoked: {
    title: "This ticket has been revoked",
    description:
      "This ticket is no longer valid for entry. Please contact the event organizer if you think this is a mistake.",
  },
  error: {
    title: "We couldn’t load your ticket",
    description:
      "The ticket service is temporarily unavailable. Please try again in a moment. Your registration has not been changed.",
  },
};

export default function TicketState({
  state,
  accessToken,
}: {
  state: keyof typeof messages;
  accessToken?: string;
}) {
  const message = messages[state];
  return (
    <section className={styles.state} aria-labelledby="ticket-state-title">
      <span className={styles.stateIcon} aria-hidden="true">
        {state === "revoked" ? "×" : "!"}
      </span>
      <p className={styles.eyebrow}>Your digital ticket</p>
      <h1 id="ticket-state-title">{message.title}</h1>
      <p className={styles.description} role="alert">
        {message.description}
      </p>
      {state === "error" && <RetryTicketButton />}
      {(state === "unauthenticated" || state === "invalid") && accessToken && (
        <Link className={styles.button} prefetch={false}
          href={`/login?returnTo=${encodeURIComponent(`/ticket/${accessToken}`)}`}>
          {state === "invalid" ? "Sign in with another account" : "Sign in"}
        </Link>
      )}
    </section>
  );
}

export function TicketLoading() {
  return (
    <section
      className={styles.state}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className={styles.spinner} aria-hidden="true" />
      <h1>Finding your ticket</h1>
      <p className={styles.description}>
        Please wait while we check your registration.
      </p>
    </section>
  );
}
