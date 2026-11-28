import Image from "next/image";
import type { Ticket } from "@/types/ticket";
import { PrintTicketButton } from "./TicketActions";
import styles from "./Ticket.module.css";

export default function TicketView({
  ticket,
  qrImage,
  isMock,
}: {
  ticket: Ticket;
  qrImage: string;
  isMock: boolean;
}) {
  const eventDate = new Date(ticket.startsAt);
  const timeZone = ticket.timeZone || "UTC";
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(eventDate);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  }).format(eventDate);

  return (
    <>
      {isMock && (
        <p className={styles.demo} role="note">
          Development preview · Sample ticket, not valid for entry
        </p>
      )}
      <div className={styles.confirmation}>
        <span className={styles.check} aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>
        </span>
        <p className={styles.eyebrow}>Registration approved</p>
        <h1>You’re on the list.</h1>
        <p className={styles.description}>
          Your registration has been accepted. We look forward to seeing you.
        </p>
      </div>

      <article className={styles.ticket} aria-labelledby="event-title">
        <header className={styles.ticketHeader}>
          <span className={styles.eyebrow}>Your invitation to</span>
          <h2 id="event-title">{ticket.eventTitle}</h2>
          <span className={styles.badge}>Admission confirmed</span>
        </header>
        <div className={styles.ticketBody}>
          <dl className={styles.details}>
            <div>
              <dt>Participant</dt>
              <dd className={styles.participant}>{ticket.participantName}</dd>
            </div>
            <div>
              <dt>Date &amp; time</dt>
              <dd>
                <time dateTime={ticket.startsAt}>
                  {date}
                  <br />
                  <span className={styles.muted}>{time}</span>
                </time>
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{ticket.location}</dd>
            </div>
          </dl>
          <section className={styles.qrSection} aria-labelledby="qr-title">
            <h3 id="qr-title">Your entry QR code</h3>
            <Image
              className={styles.qr}
              src={qrImage}
              width={320}
              height={320}
              unoptimized
              alt="Ticket QR code for scanning at event check-in"
            />
            <p>
              Show this code at the entrance.
              <br />
              One ticket, one participant.
            </p>
          </section>
        </div>
        <footer className={styles.ticketFooter}>
          Issued by <span>Eventina</span> · Keep your ticket link private.
        </footer>
      </article>

      <div className={styles.actions}>
        <PrintTicketButton />
        <p>
          Bring this ticket on your phone or as a printed copy.
          <br />
          Keep the QR code clear and fully visible.
        </p>
      </div>
    </>
  );
}
