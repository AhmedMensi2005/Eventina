"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { eventService } from "@/services/event.service";
import { CheckInError, checkInService } from "@/services/check-in.service";
import type { AttendanceStats, CheckInPage, CheckInRequest, TicketVerification } from "@/types/check-in";
import QrScanner from "./QrScanner";
import { createSubmissionGuard, displayCheckInTime, usedTicketMessage } from "./check-in-utils";
import styles from "./CheckIns.module.css";

const errorMessage = (error: unknown) => error instanceof CheckInError ? error.message : "Unable to load event attendance. Please try again.";
type Selection = { request: CheckInRequest; result: TicketVerification };

export default function CheckIns({ eventId }: { eventId: number }) {
  const [title, setTitle] = useState("");
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [list, setList] = useState<CheckInPage | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [blocked, setBlocked] = useState(false);
  const guard = useRef(createSubmissionGuard());
  const active = useRef(true);
  const panel = useRef<HTMLHeadingElement>(null);
  const manualInput = useRef<HTMLInputElement>(null);
  const validId = Number.isSafeInteger(eventId) && eventId > 0;

  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => { if (selection) panel.current?.focus(); }, [selection]);
  useEffect(() => {
    if (!validId) return;
    let cancelled = false;
    void eventService.getEventById(eventId).then((event) => {
      if (!cancelled) setTitle(event.title);
    }).catch(() => { /* Attendance errors have a dedicated retry action below. */ });
    return () => { cancelled = true; };
  }, [eventId, validId, revision]);

  useEffect(() => {
    if (!validId) return;
    const controller = new AbortController();
    // Delay search requests; abort stale responses when the query changes.
    const timer = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      void Promise.all([
        checkInService.list(eventId, page, search.trim(), controller.signal),
        checkInService.stats(eventId, controller.signal),
      ]).then(([rows, counts]) => {
        if (controller.signal.aborted) return;
        setList(rows); setStats(counts); setBlocked(false);
      }).catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
        if (error instanceof CheckInError && ["FORBIDDEN", "UNAUTHENTICATED"].includes(error.code)) {
          setBlocked(true); setList(null); setStats(null); setSelection(null); setScanning(false);
        }
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [eventId, validId, page, search, revision]);

  const refresh = () => { setLoading(true); setRevision((n) => n + 1); };
  const verify = useCallback((ticketCode: string, method: CheckInRequest["method"]) => {
    return guard.current.run(async () => {
      if (blocked) return;
      const request = { ticketCode: ticketCode.trim(), method };
      if (!request.ticketCode) return;
      setBusy(true); setScanning(false); setSelection(null); setActionError(""); setSuccess(""); setCode("");
      try {
        const result = await checkInService.verify(eventId, request);
        if (!active.current) return;
        setSelection({ request, result });
      } catch (error) {
        if (!active.current) return;
        setActionError(error instanceof CheckInError && error.code === "ALREADY_CHECKED_IN" ? usedTicketMessage(error.checkIn) : errorMessage(error));
        if (error instanceof CheckInError && ["FORBIDDEN", "UNAUTHENTICATED"].includes(error.code)) {
          setBlocked(true); setList(null); setStats(null);
        }
      } finally { if (active.current) setBusy(false); }
    });
  }, [eventId, blocked]);
  const onScan = useCallback((value: string) => { void verify(value, "QR_SCAN"); }, [verify]);

  const confirm = () => guard.current.run(async () => {
    if (!selection || selection.result.ticketStatus !== "VALID" || blocked) return;
    setBusy(true); setActionError("");
    try {
      await checkInService.confirm(eventId, selection.request);
      if (!active.current) return;
      setSuccess("Attendance confirmed. You can scan or enter the next ticket.");
      setSelection(null); setCode(""); setPage(0); refresh(); manualInput.current?.focus();
    } catch (error) {
      if (!active.current) return;
      // A timeout may occur after the server commits. Never blindly retry a POST.
      // Clear the old verification; the operator must verify the ticket again.
      setSelection(null);
      if (error instanceof CheckInError && ["FORBIDDEN", "UNAUTHENTICATED"].includes(error.code)) {
        setBlocked(true); setList(null); setStats(null);
      }
      setActionError(error instanceof CheckInError && error.code === "ALREADY_CHECKED_IN"
        ? usedTicketMessage(error.checkIn)
        : `${errorMessage(error)} Verify the ticket again before attempting another confirmation.`);
      refresh();
    } finally { if (active.current) setBusy(false); }
  });

  if (!validId) return <main className={styles.container} data-check-ins><h1>Check-ins</h1><p role="alert">This event URL does not contain a valid event ID.</p></main>;
  return <main className={styles.container} data-check-ins>
    <header className={styles.row}>
      <div><p className={styles.eyebrow}>EVENT ATTENDANCE · EVENT {eventId}</p><h1>Check-ins</h1><p>{title || "Event title unavailable"}</p></div>
      <button type="button" onClick={refresh} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</button>
    </header>
    {loadError && <div role="alert" className={styles.error}>{loadError} <button type="button" onClick={refresh} disabled={loading}>Try again</button></div>}
    {blocked && <p><Link href="/login">Sign in with an authorized account</Link></p>}
    <section aria-label="Attendance statistics" className={styles.card} aria-busy={loading}>
      <div className={styles.stats}>
        <div><span>Eligible registrations</span><strong>{stats?.totalEligibleParticipants ?? "—"}</strong></div>
        <div><span>Checked in (all time)</span><strong>{stats?.totalCheckedInParticipants ?? "—"}</strong></div>
        <div><span>Remaining eligible</span><strong>{stats?.remainingEligibleParticipants ?? "—"}</strong></div>
      </div>
      <label htmlFor="attendance-progress">Eligible attendance: {stats ? `${stats.attendancePercentage}% (${stats.eligibleCheckedInParticipants} of ${stats.totalEligibleParticipants})` : "unavailable"}</label>
      <progress id="attendance-progress" max={100} value={stats?.attendancePercentage ?? 0} />
      <p className={styles.hint}>Historical check-ins include participants whose registrations were later cancelled. {loadError && "Displayed counts may be out of date."}</p>
    </section>
    <section className={styles.card} aria-label="Verify a ticket" aria-busy={busy}>
      <div className={styles.row}><h2>Welcome your participants</h2><button className={styles.primary} type="button" disabled={busy || !!selection || blocked} onClick={() => { setActionError(""); setSuccess(""); setScanning(true); }}>Scan QR Code</button></div>
      <form onSubmit={(event) => { event.preventDefault(); void verify(code, "MANUAL_CODE"); }}>
        <label htmlFor="ticket-code">Manual ticket code</label>
        <div className={styles.row}><input ref={manualInput} id="ticket-code" value={code} onChange={(event) => setCode(event.target.value)} disabled={busy || !!selection || blocked} maxLength={2048} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Enter or paste the admission code" required /><button type="submit" disabled={busy || !!selection || blocked || !code.trim()}>{busy ? "Processing…" : "Verify ticket"}</button></div>
      </form>
      <p className={styles.hint}>Use the exact QR admission code, not the emailed ticket-page link. Verification does not consume the ticket.</p>
    </section>
    {scanning && !busy && !selection && !blocked && <QrScanner onCode={onScan} onClose={() => { setScanning(false); manualInput.current?.focus(); }} />}
    {actionError && <p role="alert" className={styles.error}>{actionError}</p>}
    {success && <p role="status" className={styles.success}>{success}</p>}
    {selection && <section className={styles.card} aria-labelledby="verification-title" aria-busy={busy}>
      <h2 id="verification-title" ref={panel} tabIndex={-1}>Participant verification</h2>
      <dl className={styles.details}>
        <div><dt>Full name</dt><dd>{selection.result.participant.fullName}</dd></div>
        <div><dt>Email</dt><dd>{selection.result.participant.email ?? "Not shared"}</dd></div>
        <div><dt>Registration</dt><dd>{selection.result.registrationStatus}</dd></div>
        <div><dt>Registered at (event local time)</dt><dd>{selection.result.registeredAt.replace("T", " ")}</dd></div>
        <div><dt>Registration ID</dt><dd>{selection.result.registrationId}</dd></div>
        <div><dt>Ticket validity</dt><dd>{selection.result.ticketStatus === "VALID" ? "Valid — awaiting your confirmation" : "Already used"}</dd></div>
      </dl>
      {selection.result.checkIn && <p role="alert" className={styles.error}>{usedTicketMessage(selection.result.checkIn)}</p>}
      <div className={styles.row}><button type="button" disabled={busy} onClick={() => { setSelection(null); manualInput.current?.focus(); }}>{selection.result.ticketStatus === "VALID" ? "Cancel" : "Dismiss"}</button>
        {selection.result.ticketStatus === "VALID" && <button type="button" className={styles.primary} disabled={busy || blocked} onClick={() => void confirm()}>{busy ? "Confirming…" : "Confirm Check-in"}</button>}
      </div>
    </section>}
    <section className={styles.card} aria-labelledby="history-title" aria-busy={loading}>
      <div className={styles.row}><h2 id="history-title">Checked-in participants</h2><span>{list?.totalElements ?? "—"} matching participants</span></div>
      <label htmlFor="participant-search">Search participants</label><input id="participant-search" type="search" maxLength={100} value={search} placeholder="Search by name or email" onChange={(event) => { setLoading(true); setSearch(event.target.value); setPage(0); }} />
      {loading ? <p role="status">Loading attendance…</p> : !loadError && list?.content.length === 0 ? <p>{search.trim() ? "No participants match your search." : "No participants have checked in yet."}</p> : null}
      {!loading && list && list.content.length > 0 && <div className={styles.tableScroll}><table><caption className={styles.hint}>{loadError ? "Previously loaded attendance — may be out of date" : "Attendance history"}</caption><thead><tr><th>Participant</th><th>Email</th><th>Checked in</th><th>Method</th><th>Status</th><th>Checked in by</th></tr></thead><tbody>
        {list.content.map((entry) => <tr key={entry.checkIn!.id}><td>{entry.participant.fullName}</td><td>{entry.participant.email ?? "Not shared"}</td><td><time dateTime={entry.checkIn!.checkedInAt}>{displayCheckInTime(entry.checkIn!.checkedInAt)}</time></td><td>{entry.checkIn!.method === "QR_SCAN" ? "QR scan" : "Manual code"}</td><td><span className={styles.badge}>Checked in</span>{entry.registrationStatus !== "CONFIRMED" && <small>Registration: {entry.registrationStatus}</small>}</td><td>{entry.checkIn!.performedBy.fullName}</td></tr>)}
      </tbody></table></div>}
      {list && list.totalPages > 1 && <nav aria-label="Attendance pages" className={styles.row}><button type="button" disabled={loading || page === 0} onClick={() => { setLoading(true); setPage((n) => n - 1); }}>Previous</button><span>Page {page + 1} of {list.totalPages}</span><button type="button" disabled={loading || page + 1 >= list.totalPages} onClick={() => { setLoading(true); setPage((n) => n + 1); }}>Next</button></nav>}
    </section>
  </main>;
}
