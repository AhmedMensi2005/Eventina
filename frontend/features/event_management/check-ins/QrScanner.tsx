"use client";

import { useEffect, useRef, useState } from "react";
import { cameraErrorMessage, startScannerSession } from "./scanner-session";
import styles from "./CheckIns.module.css";

export default function QrScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    let delivered = false;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return;
    void import("qr-scanner").then(({ default: Scanner }) => {
      if (disposed || !video.current) return;
      const scanner = new Scanner(video.current, (result) => {
        if (disposed || delivered || !result.data) return;
        delivered = true;
        scanner.stop();
        onCode(result.data);
      }, { preferredCamera: "environment", maxScansPerSecond: 5, returnDetailedScanResult: true, highlightScanRegion: true });
      let stream: MediaStream | null = null;
      const preview = video.current;
      stop = startScannerSession({
        async start() {
          // Acquire directly: qr-scanner collapses permission/busy failures into
          // "Camera not found", which would hide the actionable browser error.
          const granted = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } }, audio: false,
          });
          if (disposed) { granted.getTracks().forEach((track) => track.stop()); return; }
          stream = granted;
          preview.srcObject = granted;
          await scanner.start();
        },
        destroy() {
          scanner.destroy();
          stream?.getTracks().forEach((track) => track.stop());
          preview.srcObject = null;
        },
      }, (cause) => setError(cameraErrorMessage(cause)));
    }).catch(() => { if (!disposed) setError("Unable to load the scanner. Enter the ticket code manually."); });
    return () => { disposed = true; stop?.(); };
  }, [onCode]);

  const unsupported = typeof window !== "undefined" && (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia);
  return <section className={styles.card} aria-label="QR scanner">
    <div className={styles.row}><h2>Scan participant QR code</h2><button type="button" onClick={onClose}>Close scanner</button></div>
    <p>Place one ticket inside the frame. Camera access requires HTTPS or localhost.</p>
    <video ref={video} className={styles.video} autoPlay muted playsInline aria-label="Live camera preview" onPlaying={() => setReady(true)} />
    {(!ready && !error && !unsupported) && <p role="status">Waiting for camera access…</p>}
    {(error || unsupported) && <p role="alert" className={styles.error}>{error || "Camera access is unavailable. Use HTTPS or localhost, or enter the code manually."}</p>}
    <p>Scanning stops when a code is detected. Review the participant before confirming attendance.</p>
  </section>;
}
