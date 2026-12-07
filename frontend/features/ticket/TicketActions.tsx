"use client";

import { useState } from "react";
import styles from "./Ticket.module.css";

export function ManualAdmissionCode({ code }: { code: string }) {
  const [message, setMessage] = useState("");
  return (
    <details className={styles.manualCode}>
      <summary>Camera unavailable? Show manual entry code</summary>
      <p>Share only with event staff at the entrance. This is the same credential as your QR code.</p>
      <code>{code}</code>
      <button type="button" className={styles.button} onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setMessage("Entry code copied.");
        } catch {
          setMessage("Copy unavailable. Select the entry code above and copy it manually.");
        }
      }}>Copy entry code</button>
      <span role="status">{message}</span>
    </details>
  );
}

export function PrintTicketButton() {
  return (
    <button
      className={styles.button}
      type="button"
      onClick={() => window.print()}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <path d="M6 14h12v7H6zM17 12h1" />
      </svg>
      Print ticket
    </button>
  );
}

export function RetryTicketButton() {
  return (
    <button
      className={styles.button}
      type="button"
      onClick={() => window.location.reload()}
    >
      Try again
    </button>
  );
}
