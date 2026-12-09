"use client";

import Link from "next/link";

import JoinForm from "@/features/event_management/joinforum/JoinForm";
import { useEventRegistration, useRefreshEventRegistration } from "@/features/navigation/events/EventRegistrationProvider";
import { registrationDone } from "@/features/navigation/events/eventPresentation";
import styles from "@/features/navigation/events/EventPage.module.css";

function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={styles.done} role="status">
      <span className={styles.doneTitle}>{title}</span>
      <span className={styles.sub}>{text}</span>
      {children}
    </div>
  );
}

/**
 * Public registration form. Only signed-in participants may submit answers:
 * staff accounts browse events but never register. The state of the person's
 * registration comes from the event page, so a request already sent is not asked twice.
 */
export default function PublicJoinForm({ eventId }: { eventId: number }) {
  const state = useEventRegistration();
  const refresh = useRefreshEventRegistration();
  const done = registrationDone(state);

  if (state.kind === "guest") {
    return (
      <Notice title="Log in to register" text="You need an Eventina account to send a registration request.">
        <Link href="/login" className={styles.doneLink}>Log in</Link>
      </Notice>
    );
  }

  if (state.kind === "loading") {
    return <p role="status">Loading the form…</p>;
  }

  if (state.kind === "staff") {
    return (
      <div>
        <Notice
          title="Staff account"
          text="Accounts of the organizing team cannot register for events. You can still preview the form below."
        />
        <JoinForm eventId={eventId} canSubmit={false} />
      </div>
    );
  }

  if (done) return <Notice title={done.title} text={done.text} />;

  return <JoinForm eventId={eventId} onSubmitted={refresh} />;
}
