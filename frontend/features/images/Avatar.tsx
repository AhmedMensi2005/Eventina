"use client";

import { useState } from "react";
import { pictureToShow } from "./imageUrl";
import styles from "./Avatar.module.css";

type Props = {
  // Address of the picture; empty when there is none.
  src?: string | null;
  // Shown when there is no picture or it cannot be loaded.
  fallback: string;
  // The existing tile of the page (size, shape, colours).
  className: string;
  // "contain" keeps the whole picture, for logos.
  fit?: "cover" | "contain";
};

// A tile with the picture, or with the initials when there is none.
export default function Avatar({ src, fallback, className, fit = "cover" }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const shown = pictureToShow(src, failedSrc);

  if (!shown) return <span className={className} aria-hidden="true">{fallback}</span>;
  return (
    <span className={`${className} ${styles.photo} ${fit === "contain" ? styles.contain : styles.cover}`} aria-hidden="true">
      {/* The address comes from the backend, so next/image cannot be configured for it. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={shown} alt="" onError={() => setFailedSrc(shown)} />
    </span>
  );
}
